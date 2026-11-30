import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService, type DbClient } from '../../prisma/prisma.service.js';
import { publish } from '../events/live-events.js';
import type { NotificationPageEntity } from './entities/notification.entity.js';

type Client = DbClient;

export type NotificationType =
  | 'request.created'
  | 'request.accepted'
  | 'request.rejected'
  | 'request.cancelled'
  | 'agreement.revised'
  | 'agreement.confirmed'
  | 'rental.handover'
  | 'rental.received'
  | 'rental.return_confirmed'
  | 'rental.completed'
  | 'rental.due_soon'
  | 'rental.overdue'
  | 'message.received'
  | 'review.received'
  | 'listing.hidden'
  | 'listing.restored'
  | 'shop.suspended'
  | 'shop.reactivated'
  | 'report.closed';

/** The four kinds of event email, each with its own on/off setting (PRD NOTIF-07). */
export type EmailGroup = 'requests' | 'agreements' | 'reminders' | 'messages';

/** Which notifications are also emailed. The rest stay in the app only. */
export const EMAIL_GROUPS: Partial<Record<NotificationType, EmailGroup>> = {
  'request.created': 'requests',
  'request.accepted': 'requests',
  'request.rejected': 'requests',
  'request.cancelled': 'requests',
  'agreement.confirmed': 'agreements',
  'rental.due_soon': 'reminders',
  'rental.overdue': 'reminders',
  'message.received': 'messages',
};

export interface NewNotification {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  /** An app path such as /app/rentals/<id>, opened when the notification is clicked. */
  link?: string | null;
}

/** The people and names around a rental request, for writing notifications about it. */
export interface RequestParties {
  requestId: string;
  renterId: string;
  ownerId: string;
  renterName: string;
  shopName: string;
  itemName: string;
  link: string;
}

const PAGE_SIZE = 20;
const TITLE_MAX = 150;

export const rentalLink = (requestId: string) => `/app/rentals/${requestId}`;
export const conversationLink = (conversationId: string) => `/app/messages/${conversationId}`;

/**
 * In-app notifications (PRD 5.10). They are written in the same transaction as the change they
 * describe, so a notification never announces something that did not happen; the live event that
 * tells open apps to reload goes out when that transaction commits. Each user sees only their own.
 */
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.db;
  }

  async notify(client: Client, notifications: NewNotification[]): Promise<void> {
    for (const n of notifications) {
      await client.orm.public.Notification.create({
        userId: n.userId,
        type: n.type,
        title: n.title.length > TITLE_MAX ? `${n.title.slice(0, TITLE_MAX - 1)}…` : n.title,
        body: n.body ?? null,
        link: n.link ?? null,
        // The email job picks these up once the transaction commits.
        emailStatus: EMAIL_GROUPS[n.type] ? 'pending' : 'none',
      });
    }
    // Their open apps reload notifications, requests and rentals as soon as this commits.
    await publish(client, { userIds: [...new Set(notifications.map((n) => n.userId))], kind: 'notification' });
  }

  /** Whether the user already has a notification of this type for this link (only unread ones, if asked). */
  async exists(client: Client, userId: string, type: NotificationType, link: string, unreadOnly = false): Promise<boolean> {
    let query = client.orm.public.Notification.where({ userId, type, link });
    if (unreadOnly) query = query.where((n) => n.readAt.isNull());
    return (await query.first()) !== null;
  }

  async parties(client: Client, requestId: string): Promise<RequestParties> {
    const db = client.orm.public;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
    if (!request || !item || !shop) throw new NotFoundException('Request not found');
    const profile = await db.UserProfile.where({ userId: request.renterId }).first();
    return {
      requestId,
      renterId: request.renterId,
      ownerId: shop.ownerId,
      renterName: profile?.fullName ?? 'The renter',
      shopName: shop.name,
      itemName: item.name,
      link: rentalLink(requestId),
    };
  }

  async page(userId: string, before?: string): Promise<NotificationPageEntity> {
    const db = this.db.orm.public;
    let query = db.Notification.where({ userId }).orderBy([(n) => n.createdAt.desc(), (n) => n.id.desc()]);
    if (before) {
      const anchor = await db.Notification.where({ id: before, userId }).first();
      if (anchor) query = query.cursor({ createdAt: anchor.createdAt, id: anchor.id });
    }
    const rows = await query.limit(PAGE_SIZE + 1).all();
    return {
      notifications: rows.slice(0, PAGE_SIZE).map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, link: n.link, readAt: n.readAt, createdAt: n.createdAt })),
      hasMore: rows.length > PAGE_SIZE,
      unread: await this.unreadCount(userId),
    };
  }

  async unreadCount(userId: string): Promise<number> {
    return (await this.db.orm.public.Notification.where({ userId }).where((n) => n.readAt.isNull()).select('id').all()).length;
  }

  async markRead(userId: string, id: string): Promise<void> {
    const found = await this.db.orm.public.Notification.where({ id, userId }).first();
    if (!found) throw new NotFoundException('Notification not found');
    if (!found.readAt) await this.db.orm.public.Notification.where({ id }).update({ readAt: new Date() });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.db.orm.public.Notification.where({ userId }).where((n) => n.readAt.isNull()).updateAll({ readAt: new Date() });
  }
}
