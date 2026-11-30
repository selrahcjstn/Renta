import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { isUniqueViolation } from '../../common/db-errors.js';
import { toMoneyString } from '../../common/money.js';
import { PrismaService, type DbClient } from '../../prisma/prisma.service.js';
import { publish } from '../events/live-events.js';
import { cardImage, type ImageRow } from '../items/entities/item.entity.js';
import { NotificationsService, conversationLink } from '../notifications/notifications.service.js';
import type { MessagePageDto, StartConversationDto } from './dto/message.dto.js';
import type { ConversationEntity, MessageEntity, MessagePageEntity } from './entities/conversation.entity.js';

interface ConversationRow {
  id: string;
  providerId: string;
  renterId: string;
  itemId: string | null;
  rentalRequestId: string | null;
  updatedAt: Date;
}

const PUBLIC_ITEM_STATUSES = ['active', 'unavailable'];
const DEFAULT_PAGE = 30;
const INBOX_LIMIT = 50;
const UNREAD_CAP = 100;

/** The card-sized first photo of an item. */
const coverOf = (images: (ImageRow & { itemId: string })[], itemId: string) => {
  const first = images.filter((i) => i.itemId === itemId).sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return first ? cardImage(first) : null;
};

/**
 * Private messaging between a renter and a shop (PRD 5.7). A thread belongs to one renter and
 * one shop, optionally about one item; the database keeps it unique. Only its two participants
 * can read or write it (MSG-03); anyone else gets a 404, so ids reveal nothing.
 */
@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  /** Finds the thread for a shop, item or request, creating it on first use. */
  async start(viewerId: string, dto: StartConversationDto): Promise<ConversationEntity> {
    const given = [dto.shopId, dto.itemId, dto.rentalRequestId].filter(Boolean).length;
    if (given !== 1) {
      throw new BadRequestException({ message: 'Choose a shop, an item or a request.', errors: ['exactly one of shopId, itemId, rentalRequestId is required'] });
    }
    const db = this.db.orm.public;
    let thread: { providerId: string; renterId: string; ownerId: string; itemId: string | null; rentalRequestId: string | null };

    if (dto.rentalRequestId) {
      // Either side of a request can open its thread.
      const request = await db.RentalRequest.where({ id: dto.rentalRequestId }).first();
      const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
      const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
      if (!request || !item || !shop || (viewerId !== request.renterId && viewerId !== shop.ownerId)) {
        throw new NotFoundException('Request not found');
      }
      thread = { providerId: shop.id, renterId: request.renterId, ownerId: shop.ownerId, itemId: item.id, rentalRequestId: request.id };
    } else {
      // Renters start threads from a public shop or item page (MSG-01).
      const item = dto.itemId ? await db.Item.where({ id: dto.itemId }).first() : null;
      if (dto.itemId && (!item || !PUBLIC_ITEM_STATUSES.includes(item.status))) throw new NotFoundException('This item is not available.');
      const shop = await db.ProviderProfile.where({ id: item?.providerId ?? dto.shopId! }).first();
      if (!shop || shop.status !== 'active') throw new NotFoundException('This shop is not available.');
      if (shop.ownerId === viewerId) throw new ForbiddenException("You can't message your own shop.");
      thread = { providerId: shop.id, renterId: viewerId, ownerId: shop.ownerId, itemId: item?.id ?? null, rentalRequestId: null };
    }

    const id = await this.findOrCreate(thread);
    return this.get(viewerId, id);
  }

  /** My threads, most recent activity first (MSG-02). */
  async list(viewerId: string): Promise<ConversationEntity[]> {
    const ids = await this.myConversationIds(viewerId);
    if (ids.length === 0) return [];
    const rows = await this.db.orm.public.Conversation.where((c) => c.id.in(ids))
      .orderBy((c) => c.updatedAt.desc())
      .limit(INBOX_LIMIT)
      .all();
    return this.toEntities(rows, viewerId);
  }

  async get(viewerId: string, id: string): Promise<ConversationEntity> {
    const row = await this.requireParticipant(viewerId, id);
    return (await this.toEntities([row], viewerId))[0]!;
  }

  /** How many threads have unread messages, for the navigation badge (MSG-06). */
  async unreadCount(viewerId: string): Promise<number> {
    const ids = await this.myConversationIds(viewerId);
    const rows = ids.length ? await this.db.orm.public.Conversation.where((c) => c.id.in(ids)).all() : [];
    const entities = await this.toEntities(rows, viewerId, { lastMessage: false });
    return entities.filter((c) => c.unread > 0).length;
  }

  /** A page of messages, oldest first; `before` loads older ones (MSG-04, MSG-05). */
  async messages(viewerId: string, id: string, query: MessagePageDto): Promise<MessagePageEntity> {
    await this.requireParticipant(viewerId, id);
    const limit = query.limit ?? DEFAULT_PAGE;
    let page = this.db.orm.public.Message.where({ conversationId: id }).orderBy([(m) => m.createdAt.desc(), (m) => m.id.desc()]);
    if (query.before) {
      const anchor = await this.db.orm.public.Message.where({ id: query.before }).first();
      if (!anchor || anchor.conversationId !== id) throw new BadRequestException({ message: 'Unknown message.', errors: ['before must be a message of this conversation'] });
      page = page.cursor({ createdAt: anchor.createdAt, id: anchor.id });
    }
    const rows = await page.limit(limit + 1).all();
    return {
      messages: rows.slice(0, limit).reverse().map((m) => this.toMessage(m, viewerId)),
      hasMore: rows.length > limit,
    };
  }

  async send(viewerId: string, id: string, body: string): Promise<MessageEntity> {
    const conversation = await this.requireParticipant(viewerId, id);
    const message = await this.db.transaction(async (tx) => {
      const created = await tx.orm.public.Message.create({ conversationId: conversation.id, senderId: viewerId, body });
      // Sending moves the thread to the top of both inboxes and counts as reading it.
      await tx.orm.public.Conversation.where({ id: conversation.id }).update({ updatedAt: created.createdAt });
      await tx.orm.public.ConversationParticipant.where({ conversationId: conversation.id, userId: viewerId }).update({ lastReadAt: created.createdAt });
      const recipient = await this.notifyRecipient(tx, conversation, viewerId, body);
      // Both sides' open apps (the sender may have other tabs) reload the thread once this commits.
      await publish(tx, { userIds: recipient ? [viewerId, recipient] : [viewerId], kind: 'message', conversationId: conversation.id });
      return created;
    });
    return this.toMessage(message, viewerId);
  }

  /**
   * Tells the other participant (PRD NOTIF-03), and returns who that is. While they have an unread
   * notification for this thread, no new one is added, so a conversation never floods their
   * notifications.
   */
  private async notifyRecipient(client: DbClient, conversation: ConversationRow, senderId: string, body: string): Promise<string | null> {
    const db = client.orm.public;
    const shop = await db.ProviderProfile.where({ id: conversation.providerId }).first();
    if (!shop) return null;
    const recipient = senderId === conversation.renterId ? shop.ownerId : conversation.renterId;
    const link = conversationLink(conversation.id);
    if (await this.notifications.exists(client, recipient, 'message.received', link, true)) return recipient;
    const sender = senderId === conversation.renterId ? ((await db.UserProfile.where({ userId: senderId }).first())?.fullName ?? 'A renter') : shop.name;
    const preview = body.length > 120 ? `${body.slice(0, 119)}…` : body;
    await this.notifications.notify(client, [{ userId: recipient, type: 'message.received', title: `New message from ${sender}`, body: preview, link }]);
    return recipient;
  }

  async markRead(viewerId: string, id: string): Promise<void> {
    await this.requireParticipant(viewerId, id);
    await this.db.orm.public.ConversationParticipant.where({ conversationId: id, userId: viewerId }).update({ lastReadAt: new Date() });
  }

  private async findOrCreate(thread: { providerId: string; renterId: string; ownerId: string; itemId: string | null; rentalRequestId: string | null }): Promise<string> {
    const find = () =>
      this.db.orm.public.Conversation.where({ providerId: thread.providerId, renterId: thread.renterId })
        .where((c) => (thread.itemId ? c.itemId.eq(thread.itemId) : c.itemId.isNull()))
        .first();
    const linkRequest = async (row: { id: string; rentalRequestId: string | null }) => {
      if (thread.rentalRequestId && row.rentalRequestId !== thread.rentalRequestId) {
        await this.db.orm.public.Conversation.where({ id: row.id }).update({ rentalRequestId: thread.rentalRequestId });
      }
      return row.id;
    };

    const existing = await find();
    if (existing) return linkRequest(existing);
    try {
      return await this.db.transaction(async (tx) => {
        const created = await tx.orm.public.Conversation.create({
          providerId: thread.providerId,
          renterId: thread.renterId,
          itemId: thread.itemId,
          rentalRequestId: thread.rentalRequestId,
        });
        for (const userId of [thread.renterId, thread.ownerId]) {
          await tx.orm.public.ConversationParticipant.create({ conversationId: created.id, userId });
        }
        return created.id;
      });
    } catch (error) {
      // Opened twice at the same moment: the unique index kept one thread, so use it.
      const winner = isUniqueViolation(error) ? await find() : null;
      if (!winner) throw error;
      return linkRequest(winner);
    }
  }

  private async myConversationIds(userId: string): Promise<string[]> {
    const rows = await this.db.orm.public.ConversationParticipant.where({ userId }).all();
    return rows.map((r) => r.conversationId);
  }

  private async requireParticipant(viewerId: string, id: string): Promise<ConversationRow> {
    const db = this.db.orm.public;
    const [conversation, participant] = await Promise.all([
      db.Conversation.where({ id }).first(),
      db.ConversationParticipant.where({ conversationId: id, userId: viewerId }).first(),
    ]);
    if (!conversation || !participant) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  private toMessage(m: { id: string; body: string; createdAt: Date; senderId: string }, viewerId: string): MessageEntity {
    return { id: m.id, body: m.body, at: m.createdAt, mine: m.senderId === viewerId };
  }

  /** Loads what the inbox shows for many threads: the other side, item, request, last message, unread. */
  private async toEntities(rows: ConversationRow[], viewerId: string, options = { lastMessage: true }): Promise<ConversationEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const ids = rows.map((r) => r.id);
    const itemIds = rows.map((r) => r.itemId).filter((v): v is string => v !== null);
    const requestIds = rows.map((r) => r.rentalRequestId).filter((v): v is string => v !== null);
    const [shops, profiles, items, requests, mine] = await Promise.all([
      db.ProviderProfile.where((s) => s.id.in([...new Set(rows.map((r) => r.providerId))])).all(),
      db.UserProfile.where((p) => p.userId.in([...new Set(rows.map((r) => r.renterId))])).all(),
      itemIds.length ? db.Item.where((i) => i.id.in(itemIds)).all() : Promise.resolve([]),
      requestIds.length ? db.RentalRequest.where((r) => r.id.in(requestIds)).all() : Promise.resolve([]),
      db.ConversationParticipant.where({ userId: viewerId }).where((p) => p.conversationId.in(ids)).all(),
    ]);
    const [categories, images] = items.length
      ? await Promise.all([
          db.Category.where((c) => c.id.in([...new Set(items.map((i) => i.categoryId))])).all(),
          db.ItemImage.where((image) => image.itemId.in(items.map((i) => i.id))).all(),
        ])
      : [[], []];

    return Promise.all(
      rows.map(async (row): Promise<ConversationEntity> => {
        const shop = shops.find((s) => s.id === row.providerId)!;
        const role = row.renterId === viewerId ? 'renter' : 'owner';
        const renter = profiles.find((p) => p.userId === row.renterId);
        const item = items.find((i) => i.id === row.itemId);
        const request = requests.find((r) => r.id === row.rentalRequestId);
        const lastReadAt = mine.find((p) => p.conversationId === row.id)?.lastReadAt ?? null;

        const fromOthers = db.Message.where({ conversationId: row.id }).where((m) => m.senderId.neq(viewerId));
        const [unread, last] = await Promise.all([
          (lastReadAt ? fromOthers.where((m) => m.createdAt.gt(lastReadAt)) : fromOthers).select('id').limit(UNREAD_CAP).all(),
          options.lastMessage
            ? db.Message.where({ conversationId: row.id }).orderBy([(m) => m.createdAt.desc(), (m) => m.id.desc()]).first()
            : Promise.resolve(null),
        ]);

        return {
          id: row.id,
          role,
          with:
            role === 'renter'
              ? { kind: 'shop', id: shop.id, name: shop.name, imageUrl: shop.imageUrl }
              : { kind: 'renter', id: row.renterId, name: renter?.fullName ?? 'Renta user', imageUrl: renter?.avatarUrl ?? null },
          item: item
            ? {
                id: item.id,
                name: item.name,
                categorySlug: categories.find((c) => c.id === item.categoryId)?.slug ?? '',
                rentalRate: toMoneyString(item.rentalRate),
                rateUnit: item.rateUnit,
                coverUrl: coverOf(images, item.id),
              }
            : null,
          rentalRequest: request ? { id: request.id, status: request.status } : null,
          lastMessage: last ? { body: last.body, at: last.createdAt, mine: last.senderId === viewerId } : null,
          unread: unread.length,
          updatedAt: row.updatedAt,
        };
      }),
    );
  }
}
