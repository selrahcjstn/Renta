import { RatingSummaryEntity } from '../../reviews/entities/review.entity.js';
import { ApiProperty } from '@nestjs/swagger';
import { toMoneyString } from '../../../common/money.js';
import { CategoryEntity } from '../../categories/entities/category.entity.js';

export interface ItemRow {
  id: string;
  providerId: string;
  categoryId: string;
  name: string;
  description: string;
  rentalRate: string | number;
  rateUnit: string;
  depositAmount: string | number | null;
  depositTerms: string | null;
  conditions: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ImageRow {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  sortOrder: number;
}

/** The small copy for cards and lists; photos saved before thumbnails existed use the photo itself. */
export const cardImage = (image: Pick<ImageRow, 'url' | 'thumbnailUrl'>) => image.thumbnailUrl ?? image.url;

export interface BlockRow {
  id: string;
  startsAt: Date;
  endsAt: Date;
  reason: string | null;
}

export class ItemImageEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ description: 'A /uploads/… path on this API, at most 1600 px' }) url: string;
  @ApiProperty({ description: 'A 480 px copy for cards and lists (the photo itself for older uploads)' }) thumbnailUrl: string;
}

export class BlockedPeriodEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() startsAt: Date;
  @ApiProperty() endsAt: Date;
  @ApiProperty({ nullable: true, type: String }) reason: string | null;
}

export class ItemShopEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['individual', 'business'] }) providerType: string;
  @ApiProperty({ nullable: true, type: String }) logoUrl: string | null;
  @ApiProperty() area: string;
  @ApiProperty({ nullable: true, type: Number }) latitude: number | null;
  @ApiProperty({ nullable: true, type: Number }) longitude: number | null;
  @ApiProperty({ type: RatingSummaryEntity, nullable: true, description: 'From real reviews only' }) rating: RatingSummaryEntity | null;
}

/** Conditions are stored one per line; the API speaks arrays. */
export const conditionsToText = (list: string[] | undefined) => (list && list.length ? list.join('\n') : null);
const textToConditions = (text: string | null) => (text ? text.split('\n').filter(Boolean) : []);

export class ItemEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) shopId: string;
  @ApiProperty({ type: CategoryEntity }) category: CategoryEntity;
  @ApiProperty() name: string;
  @ApiProperty() description: string;
  @ApiProperty({ example: '500.00', description: 'Decimal string' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty({ nullable: true, type: String, example: '3000.00' }) depositAmount: string | null;
  @ApiProperty({ nullable: true, type: String }) depositTerms: string | null;
  @ApiProperty({ type: [String] }) conditions: string[];
  @ApiProperty({ enum: ['draft', 'active', 'unavailable', 'archived', 'hidden'] }) status: string;
  @ApiProperty({ type: [ItemImageEntity], description: 'In display order; the first is the cover' }) images: ItemImageEntity[];
  @ApiProperty({ type: [BlockedPeriodEntity], description: 'Dates the owner blocked, current and future only' }) blockedPeriods: BlockedPeriodEntity[];
  @ApiProperty({ type: ItemShopEntity, required: false }) shop?: ItemShopEntity;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;

  static from(row: ItemRow, category: CategoryEntity, images: ImageRow[], blocks: BlockRow[], shop?: ItemShopEntity): ItemEntity {
    const entity = new ItemEntity();
    entity.id = row.id;
    entity.shopId = row.providerId;
    entity.category = category;
    entity.name = row.name;
    entity.description = row.description;
    entity.rentalRate = toMoneyString(row.rentalRate);
    entity.rateUnit = row.rateUnit;
    entity.depositAmount = row.depositAmount === null ? null : toMoneyString(row.depositAmount);
    entity.depositTerms = row.depositTerms;
    entity.conditions = textToConditions(row.conditions);
    entity.status = row.status;
    entity.images = [...images].sort((a, b) => a.sortOrder - b.sortOrder).map((image) => ({ id: image.id, url: image.url, thumbnailUrl: cardImage(image) }));
    const now = Date.now();
    entity.blockedPeriods = blocks
      .filter((b) => b.endsAt.getTime() > now)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map(({ id, startsAt, endsAt, reason }) => ({ id, startsAt, endsAt, reason }));
    if (shop) entity.shop = shop;
    entity.createdAt = row.createdAt;
    entity.updatedAt = row.updatedAt;
    return entity;
  }

  /** What renters see: blocked dates without the owner's private reason. */
  toPublic(): ItemEntity {
    const copy = Object.assign(new ItemEntity(), this);
    copy.blockedPeriods = this.blockedPeriods.map((block) => Object.assign(new BlockedPeriodEntity(), block, { reason: null }));
    return copy;
  }
}
