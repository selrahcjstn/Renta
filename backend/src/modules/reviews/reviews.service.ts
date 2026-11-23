import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { isUniqueViolation } from '../../common/db-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { CreateReviewDto } from './dto/review.dto.js';
import type { RentalReviewEntity, ReviewEntity, ShopReviewsEntity } from './entities/review.entity.js';
import { shopRatings } from './ratings.js';

type Client = Pick<PrismaService['db'], 'orm'>;

const PAGE_SIZE = 10;

interface ReviewRow {
  id: string;
  rentalId: string;
  authorId: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

/** "Ana Reyes" -> "Ana R.": enough to feel personal, not enough to find someone. */
export const shortName = (fullName: string | undefined) => {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A renter';
  return parts.length === 1 ? parts[0]! : `${parts[0]} ${parts.at(-1)![0]!.toUpperCase()}.`;
};

/**
 * Reviews (PRD 5.11). Only the renter of a completed rental can review the shop, once per rental
 * (REP-06; the database keeps it to one). Reviews are public and cannot be edited.
 */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  async forRental(viewerId: string, requestId: string): Promise<RentalReviewEntity> {
    const { rental, role } = await this.context(this.db, viewerId, requestId, false);
    const review = rental ? await this.db.orm.public.Review.where({ rentalId: rental.id }).first() : null;
    return {
      canReview: role === 'renter' && rental?.status === 'COMPLETED' && !review,
      review: review ? (await this.toEntities([review]))[0]! : null,
    };
  }

  async create(viewerId: string, requestId: string, dto: CreateReviewDto): Promise<RentalReviewEntity> {
    try {
      await this.db.transaction(async (tx) => {
        const { rental, role, shopId, ownerId, itemName } = await this.context(tx, viewerId, requestId);
        if (role !== 'renter') throw new ForbiddenException('Only the renter can review this rental.');
        if (!rental || rental.status !== 'COMPLETED') throw new ConflictException('You can review a rental once it is completed.');
        await tx.orm.public.Review.create({ rentalId: rental.id, providerId: shopId, authorId: viewerId, rating: dto.rating, comment: dto.comment ?? null });
        await this.notifications.notify(tx, [
          {
            userId: ownerId,
            type: 'review.received',
            title: `New ${dto.rating}-star review`,
            body: `For ${itemName}${dto.comment ? `: "${dto.comment.length > 100 ? `${dto.comment.slice(0, 99)}…` : dto.comment}"` : '.'}`,
            link: `/app/rentals/${requestId}`,
          },
        ]);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('You already reviewed this rental.');
      throw error;
    }
    return this.forRental(viewerId, requestId);
  }

  /** A shop's public reviews, newest first, with its rating (PRD DISC-11). Hidden reviews are left out. */
  async forShop(shopId: string, before?: string): Promise<ShopReviewsEntity> {
    const db = this.db.orm.public;
    const shop = await db.ProviderProfile.where({ id: shopId }).first();
    if (!shop || shop.status !== 'active') throw new NotFoundException('This shop is not available.');
    let query = db.Review.where({ providerId: shopId })
      .where((r) => r.hiddenAt.isNull())
      .orderBy([(r) => r.createdAt.desc(), (r) => r.id.desc()]);
    if (before) {
      const anchor = await db.Review.where({ id: before, providerId: shopId }).first();
      if (anchor) query = query.cursor({ createdAt: anchor.createdAt, id: anchor.id });
    }
    const rows = await query.limit(PAGE_SIZE + 1).all();
    return {
      rating: (await shopRatings(this.db, [shopId])).get(shopId) ?? null,
      reviews: await this.toEntities(rows.slice(0, PAGE_SIZE)),
      hasMore: rows.length > PAGE_SIZE,
    };
  }

  private async context(client: Client, viewerId: string, requestId: string, lock = true) {
    const db = client.orm.public;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
    const role = !request || !shop ? null : request.renterId === viewerId ? 'renter' : shop.ownerId === viewerId ? 'owner' : null;
    if (!role || !item || !shop) throw new NotFoundException('Request not found');
    // Lock the rental so two quick submissions queue up; the unique index catches any that slip by.
    const rentals = db.Rental.where({ rentalRequestId: requestId });
    const rental = await (lock ? rentals.forUpdate() : rentals).first();
    return { rental, role, shopId: shop.id, ownerId: shop.ownerId, itemName: item.name };
  }

  private async toEntities(rows: ReviewRow[]): Promise<ReviewEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const [profiles, rentals] = await Promise.all([
      db.UserProfile.where((p) => p.userId.in([...new Set(rows.map((r) => r.authorId))])).all(),
      db.Rental.where((r) => r.id.in(rows.map((row) => row.rentalId))).all(),
    ]);
    const requests = await db.RentalRequest.where((r) => r.id.in(rentals.map((rental) => rental.rentalRequestId))).all();
    const items = await db.Item.where((i) => i.id.in([...new Set(requests.map((r) => r.itemId))])).all();
    return rows.map((row) => {
      const rental = rentals.find((r) => r.id === row.rentalId);
      const request = requests.find((r) => r.id === rental?.rentalRequestId);
      return {
        id: row.id,
        rating: row.rating,
        comment: row.comment,
        authorName: shortName(profiles.find((p) => p.userId === row.authorId)?.fullName),
        itemName: items.find((i) => i.id === request?.itemId)?.name ?? 'A rental',
        createdAt: row.createdAt,
      };
    });
  }
}
