import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { estimate, type RateUnit } from '../../common/rental.js';
import { toMoneyString } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AgreementsService, OPEN_RENTAL_STATUSES } from './agreements.service.js';
import { assertPeriodFree } from './availability.js';
import { CLOSED_RENTAL_STATUSES, RentalsService } from './rentals.service.js';
import { OPEN_STATUSES, type CreateRequestDto, type RequestListDto, type RequestStatus } from './dto/request.dto.js';
import type { RentalRequestEntity } from './entities/request.entity.js';
import { cardImage } from '../items/entities/item.entity.js';

interface RequestRow {
  id: string;
  itemId: string;
  renterId: string;
  startsAt: Date;
  endsAt: Date;
  message: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const DAY_MS = 24 * 3_600_000;
/** Requests can be made up to a year ahead. */
const MAX_LEAD_MS = 365 * DAY_MS;
/** A little slack for the time between choosing "now" and the request arriving. */
const CLOCK_SLACK_MS = 60_000;

type Action = 'accept' | 'reject' | 'cancel';

/**
 * Rental requests (PRD 5.6). A request is PENDING until the owner accepts or rejects it; the
 * renter can cancel while it is pending or accepted, and the owner can cancel one they accepted.
 * Every change is recorded with who made it and when (RENT-09). Accepted requests of the same
 * item never overlap: creating and accepting both lock the item row first (RENT-08, rule 12).
 */
@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly agreements: AgreementsService,
    private readonly rentals: RentalsService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  async create(renterId: string, dto: CreateRequestDto): Promise<RentalRequestEntity> {
    const now = Date.now();
    if (dto.startsAt.getTime() < now - CLOCK_SLACK_MS) {
      throw new BadRequestException({ message: 'Pickup must be in the future.', errors: ['startsAt must be in the future'] });
    }
    if (dto.endsAt.getTime() <= dto.startsAt.getTime()) {
      throw new BadRequestException({ message: 'Return must be after pickup.', errors: ['endsAt must be after startsAt'] });
    }
    if (dto.startsAt.getTime() > now + MAX_LEAD_MS) {
      throw new BadRequestException({ message: 'Requests can be made up to a year ahead.', errors: ['startsAt must be within 365 days'] });
    }

    const id = await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      // One request at a time per item, so the checks below see every accepted period.
      const item = await db.Item.where({ id: dto.itemId }).forUpdate().first();
      const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
      if (!item || !shop || shop.status !== 'active' || !['active', 'unavailable'].includes(item.status)) {
        throw new NotFoundException('This item is not available.');
      }
      if (shop.ownerId === renterId) throw new ForbiddenException("You can't rent your own item.");
      if (item.status !== 'active') throw new ConflictException('This item is not taking requests right now.');

      const period = { startsAt: dto.startsAt, endsAt: dto.endsAt };
      await assertPeriodFree(tx, item.id, period);
      const pending = await db.RentalRequest.where({ itemId: item.id, renterId, status: 'PENDING' }).first();
      if (pending) throw new ConflictException('You already have a pending request for this item.');

      const request = await db.RentalRequest.create({
        itemId: item.id,
        renterId,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        message: dto.message ?? null,
        status: 'PENDING',
      });
      await db.RentalRequestEvent.create({ rentalRequestId: request.id, status: 'PENDING', actorId: renterId });
      const p = await this.notifications.parties(tx, request.id);
      await this.notifications.notify(tx, [
        { userId: p.ownerId, type: 'request.created', title: `New request for ${p.itemName}`, body: `${p.renterName} wants to rent it. Accept or reject the request.`, link: p.link },
      ]);
      return request.id;
    });
    return this.get(renterId, id);
  }

  /** Requests I sent, newest first. */
  async listMine(renterId: string, query: RequestListDto): Promise<RentalRequestEntity[]> {
    await this.rentals.flagOverdue();
    const rows = await this.db.orm.public.RentalRequest.where({ renterId }).orderBy((r) => r.createdAt.desc()).all();
    return this.toEntities(await this.inScope(rows, query), renterId);
  }

  /** Requests for items in my shop, newest first (PRD RENT-04). */
  async listIncoming(ownerId: string, query: RequestListDto): Promise<RentalRequestEntity[]> {
    await this.rentals.flagOverdue();
    const db = this.db.orm.public;
    const shops = await db.ProviderProfile.where({ ownerId }).all();
    if (shops.length === 0) return [];
    const items = await db.Item.where((i) => i.providerId.in(shops.map((s) => s.id))).all();
    if (items.length === 0) return [];
    const rows = await db.RentalRequest.where((r) => r.itemId.in(items.map((i) => i.id)))
      .orderBy((r) => r.createdAt.desc())
      .all();
    return this.toEntities(await this.inScope(rows, query), ownerId);
  }

  /** One request, for its renter or the item's owner only; anyone else gets a 404. */
  async get(viewerId: string, id: string): Promise<RentalRequestEntity> {
    await this.rentals.flagOverdue();
    const row = await this.db.orm.public.RentalRequest.where({ id }).first();
    const [entity] = row ? await this.toEntities([row], viewerId) : [];
    if (!entity) throw new NotFoundException('Request not found');
    return entity;
  }

  async act(viewerId: string, id: string, action: Action): Promise<RentalRequestEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const found = await db.RentalRequest.where({ id }).first();
      // Lock the item, then the request, in the same order as create(), so concurrent changes queue up.
      const item = found ? await db.Item.where({ id: found.itemId }).forUpdate().first() : null;
      const request = item ? await db.RentalRequest.where({ id }).forUpdate().first() : null;
      const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
      if (!request || !item || !shop) throw new NotFoundException('Request not found');

      const role = request.renterId === viewerId ? 'renter' : shop.ownerId === viewerId ? 'owner' : null;
      if (!role) throw new NotFoundException('Request not found');
      const next = this.nextStatus(role, request.status as RequestStatus, action);

      if (next === 'ACCEPTED') {
        if (request.startsAt.getTime() < Date.now() - CLOCK_SLACK_MS) {
          throw new ConflictException('The pickup time has passed. Ask the renter to send a new request.');
        }
        await assertPeriodFree(tx, item.id, request, request.id);
      }
      const rental = await db.Rental.where({ rentalRequestId: request.id }).first();
      if (next === 'CANCELLED' && rental && !OPEN_RENTAL_STATUSES.includes(rental.status)) {
        throw new ConflictException('The item was already handed over, so this rental can no longer be cancelled.');
      }
      await db.RentalRequest.where({ id: request.id }).update({ status: next });
      await db.RentalRequestEvent.create({ rentalRequestId: request.id, status: next, actorId: viewerId });
      // Accepting drafts the agreement (PRD AGR-01); cancelling ends the rental with the request.
      if (next === 'ACCEPTED') await this.agreements.ensureDraft(tx, request.id);
      if (next === 'CANCELLED' && rental) await db.Rental.where({ id: rental.id }).update({ status: 'CANCELLED' });

      // Tell the other side (PRD NOTIF-02, NOTIF-05).
      const p = await this.notifications.parties(tx, request.id);
      const other = role === 'owner' ? p.renterId : p.ownerId;
      const who = role === 'owner' ? p.shopName : p.renterName;
      const message = {
        ACCEPTED: { type: 'request.accepted' as const, title: `${p.shopName} accepted your request`, body: `Review the agreement for ${p.itemName} and agree to it.` },
        REJECTED: { type: 'request.rejected' as const, title: `${p.shopName} could not take your request`, body: `Your request for ${p.itemName} was rejected. Try other dates or a similar item nearby.` },
        CANCELLED: { type: 'request.cancelled' as const, title: `${who} cancelled the request`, body: `The request for ${p.itemName} is cancelled and the dates are free again.` },
        PENDING: null,
      }[next];
      if (message) await this.notifications.notify(tx, [{ userId: other, ...message, link: p.link }]);
    });
    return this.get(viewerId, id);
  }

  /** Which status an action leads to, or why it is not allowed. */
  private nextStatus(role: 'renter' | 'owner', status: RequestStatus, action: Action): RequestStatus {
    if (action === 'accept' || action === 'reject') {
      if (role !== 'owner') throw new ForbiddenException('Only the owner can respond to a request.');
      if (status !== 'PENDING') throw new ConflictException(`This request is already ${status.toLowerCase()}.`);
      return action === 'accept' ? 'ACCEPTED' : 'REJECTED';
    }
    const allowed: RequestStatus[] = role === 'renter' ? ['PENDING', 'ACCEPTED'] : ['ACCEPTED'];
    if (!allowed.includes(status)) {
      throw new ConflictException(
        role === 'owner' && status === 'PENDING' ? 'Reject the request instead.' : `This request is already ${status.toLowerCase()}.`,
      );
    }
    return 'CANCELLED';
  }

  /** Open: pending, or accepted and not finished. Closed: rejected, cancelled or completed (TRACK-07). */
  private async inScope(rows: RequestRow[], query: RequestListDto) {
    if (!query.scope || rows.length === 0) return rows;
    const rentals = await this.db.orm.public.Rental.where((r) => r.rentalRequestId.in(rows.map((row) => row.id))).all();
    const isOpen = (row: RequestRow) => {
      const rental = rentals.find((r) => r.rentalRequestId === row.id);
      return OPEN_STATUSES.includes(row.status as RequestStatus) && !(rental && CLOSED_RENTAL_STATUSES.includes(rental.status));
    };
    return rows.filter((row) => isOpen(row) === (query.scope === 'open'));
  }

  /** Loads everything the cards need for many requests in a fixed number of queries. */
  private async toEntities(rows: RequestRow[], viewerId: string): Promise<RentalRequestEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const itemIds = [...new Set(rows.map((r) => r.itemId))];
    const items = await db.Item.where((i) => i.id.in(itemIds)).all();
    const shopIds = [...new Set(items.map((i) => i.providerId))];
    const renterIds = [...new Set(rows.map((r) => r.renterId))];
    const [shops, locations, categories, images, profiles, events, rentals] = await Promise.all([
      db.ProviderProfile.where((s) => s.id.in(shopIds)).all(),
      db.ProviderLocation.where((l) => l.providerId.in(shopIds)).all(),
      db.Category.where((c) => c.id.in([...new Set(items.map((i) => i.categoryId))])).all(),
      db.ItemImage.where((image) => image.itemId.in(itemIds)).all(),
      db.UserProfile.where((p) => p.userId.in(renterIds)).all(),
      db.RentalRequestEvent.where((e) => e.rentalRequestId.in(rows.map((r) => r.id))).all(),
      db.Rental.where((r) => r.rentalRequestId.in(rows.map((row) => row.id))).all(),
    ]);

    const result: RentalRequestEntity[] = [];
    for (const row of rows) {
      const item = items.find((i) => i.id === row.itemId);
      const shop = item && shops.find((s) => s.id === item.providerId);
      if (!item || !shop) continue;
      const role = row.renterId === viewerId ? 'renter' : shop.ownerId === viewerId ? 'owner' : null;
      if (!role) continue;
      const location = locations.find((l) => l.providerId === shop.id);
      const cover = images.filter((i) => i.itemId === item.id).sort((a, b) => a.sortOrder - b.sortOrder)[0];
      const profile = profiles.find((p) => p.userId === row.renterId);
      result.push({
        id: row.id,
        status: row.status,
        rentalStatus: rentals.find((r) => r.rentalRequestId === row.id)?.status ?? null,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        message: row.message,
        role,
        item: {
          id: item.id,
          name: item.name,
          categorySlug: categories.find((c) => c.id === item.categoryId)?.slug ?? '',
          rentalRate: toMoneyString(item.rentalRate),
          rateUnit: item.rateUnit,
          depositAmount: item.depositAmount === null ? null : toMoneyString(item.depositAmount),
          coverUrl: cover ? cardImage(cover) : null,
        },
        shop: {
          id: shop.id,
          name: shop.name,
          logoUrl: shop.imageUrl,
          area: location ? [location.barangay, location.city, location.province].filter(Boolean).join(', ') : '',
        },
        renter: { id: row.renterId, fullName: profile?.fullName ?? 'Renta user', avatarUrl: profile?.avatarUrl ?? null },
        estimate: estimate(String(item.rentalRate), item.rateUnit as RateUnit, row.startsAt, row.endsAt),
        events: events
          .filter((e) => e.rentalRequestId === row.id)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
          .map((e) => ({ status: e.status, at: e.createdAt, by: e.actorId === row.renterId ? 'renter' : e.actorId === shop.ownerId ? 'owner' : 'renta' })),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      });
    }
    return result;
  }
}
