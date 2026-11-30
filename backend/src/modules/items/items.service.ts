import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoryEntity } from '../categories/entities/category.entity.js';
import { shopRatings } from '../reviews/ratings.js';
import { ShopsService } from '../shops/shops.service.js';
import type { ShopRow } from '../shops/entities/shop.entity.js';
import type { UploadedImage } from '../storage/image.js';
import { StorageService } from '../storage/storage.service.js';
import { MAX_IMAGES, type BlockDatesDto, type CreateItemDto, type UpdateItemDto } from './dto/item.dto.js';
import { ItemEntity, conditionsToText, type ItemRow, type ItemShopEntity } from './entities/item.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

/** Statuses renters can see. Drafts, archived and moderator-hidden items stay private. */
const PUBLIC_STATUSES = ['active', 'unavailable'];

/**
 * Item listings (PRD 5.3). Owners manage items in their own open shop; anything outside it is a
 * 404, so ids of other shops' items reveal nothing. Items are archived, never deleted, so rental
 * history keeps pointing at them (PRD business rule 14).
 */
@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shops: ShopsService,
    private readonly storage: StorageService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  async listMine(userId: string): Promise<ItemEntity[]> {
    const shop = await this.shops.requireOpen(this.db, userId);
    const rows = await this.db.orm.public.Item.where({ providerId: shop.id })
      .orderBy((item) => item.createdAt.desc())
      .all();
    return this.toEntities(rows);
  }

  async getMine(userId: string, itemId: string): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    return this.toEntity(item);
  }

  async create(userId: string, dto: CreateItemDto): Promise<ItemEntity> {
    const shop = await this.shops.requireOpen(this.db, userId);
    await this.requireCategory(dto.categoryId);
    const item = await this.db.orm.public.Item.create({
      providerId: shop.id,
      categoryId: dto.categoryId,
      name: dto.name,
      description: dto.description,
      rentalRate: dto.rentalRate,
      rateUnit: dto.rateUnit,
      depositAmount: dto.depositAmount ?? null,
      depositTerms: dto.depositTerms ?? null,
      conditions: conditionsToText(dto.conditions),
      status: dto.status ?? 'draft',
    });
    return this.toEntity(item);
  }

  async update(userId: string, itemId: string, dto: UpdateItemDto): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    if (dto.categoryId) await this.requireCategory(dto.categoryId);
    const { conditions, status, ...fields } = dto;
    if (status) this.assertOwnerCanSet(item.status);
    const changes: Record<string, unknown> = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
    if (conditions !== undefined) changes['conditions'] = conditionsToText(conditions);
    if (status) changes['status'] = status;
    if (Object.keys(changes).length === 0) throw new BadRequestException('Nothing to update');
    const updated = (await this.db.orm.public.Item.where({ id: item.id }).update(changes)) ?? item;
    return this.toEntity(updated);
  }

  async setStatus(userId: string, itemId: string, status: string): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    this.assertOwnerCanSet(item.status);
    const updated = (await this.db.orm.public.Item.where({ id: item.id }).update({ status })) ?? item;
    return this.toEntity(updated);
  }

  async addImage(userId: string, itemId: string, file: UploadedImage | undefined): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    const existing = await this.db.orm.public.ItemImage.where({ itemId: item.id }).all();
    if (existing.length >= MAX_IMAGES) throw new ConflictException(`An item can have up to ${MAX_IMAGES} photos. Remove one first.`);
    const { url, thumbnailUrl } = await this.storage.savePhoto(file);
    const sortOrder = existing.reduce((max, image) => Math.max(max, image.sortOrder), -1) + 1;
    await this.db.orm.public.ItemImage.create({ itemId: item.id, url, thumbnailUrl, sortOrder });
    return this.toEntity(item);
  }

  async removeImage(userId: string, itemId: string, imageId: string): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    const image = await this.db.orm.public.ItemImage.where({ id: imageId }).first();
    if (!image || image.itemId !== item.id) throw new NotFoundException('Photo not found');
    await this.db.orm.public.ItemImage.where({ id: image.id }).deleteAll();
    await this.storage.remove(image.url);
    await this.storage.remove(image.thumbnailUrl);
    return this.toEntity(item);
  }

  /** Sets the photo order. The list must name every photo of the item exactly once. */
  async reorderImages(userId: string, itemId: string, imageIds: string[]): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    const images = await this.db.orm.public.ItemImage.where({ itemId: item.id }).all();
    const same = imageIds.length === images.length && new Set(imageIds).size === imageIds.length && images.every((i) => imageIds.includes(i.id));
    if (!same) throw new BadRequestException('Send every photo of this item exactly once, in the new order.');
    await this.db.transaction(async (tx) => {
      for (const [index, id] of imageIds.entries()) {
        await tx.orm.public.ItemImage.where({ id }).update({ sortOrder: index });
      }
    });
    return this.toEntity(item);
  }

  async blockDates(userId: string, itemId: string, dto: BlockDatesDto): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    if (dto.endsAt.getTime() <= dto.startsAt.getTime()) {
      throw new BadRequestException({ message: 'The end must be after the start.', errors: ['endsAt must be after startsAt'] });
    }
    if (dto.endsAt.getTime() <= Date.now()) {
      throw new BadRequestException({ message: 'Choose dates that have not passed yet.', errors: ['endsAt must be in the future'] });
    }
    await this.db.orm.public.ItemAvailability.create({ itemId: item.id, startsAt: dto.startsAt, endsAt: dto.endsAt, reason: dto.reason ?? null });
    return this.toEntity(item);
  }

  async unblockDates(userId: string, itemId: string, blockId: string): Promise<ItemEntity> {
    const { item } = await this.requireMine(userId, itemId);
    const block = await this.db.orm.public.ItemAvailability.where({ id: blockId }).first();
    if (!block || block.itemId !== item.id) throw new NotFoundException('Blocked dates not found');
    await this.db.orm.public.ItemAvailability.where({ id: block.id }).deleteAll();
    return this.toEntity(item);
  }

  /** A public item page (PRD ITEM-10). Owners also see their own unpublished items. */
  async publicById(itemId: string, viewerId: string | null): Promise<ItemEntity> {
    const item = await this.db.orm.public.Item.where({ id: itemId }).first();
    const shop = item ? await this.db.orm.public.ProviderProfile.where({ id: item.providerId }).first() : null;
    if (!item || !shop) throw new NotFoundException('This item is not available.');
    const isOwner = shop.ownerId === viewerId;
    if (!isOwner && (shop.status !== 'active' || !PUBLIC_STATUSES.includes(item.status))) {
      throw new NotFoundException('This item is not available.');
    }
    const entity = await this.toEntity(item, await this.shopSummary(shop));
    return isOwner ? entity : entity.toPublic();
  }

  /** A shop's public listings (PRD DISC-11), newest first. */
  async publicForShop(shopId: string): Promise<ItemEntity[]> {
    const shop = await this.db.orm.public.ProviderProfile.where({ id: shopId }).first();
    if (!shop || shop.status !== 'active') throw new NotFoundException('This shop is not available.');
    const rows = await this.db.orm.public.Item.where({ providerId: shop.id })
      .where((item) => item.status.in(PUBLIC_STATUSES))
      .orderBy((item) => item.createdAt.desc())
      .all();
    return (await this.toEntities(rows)).map((item) => item.toPublic());
  }

  private assertOwnerCanSet(current: string) {
    if (current === 'hidden') throw new ForbiddenException('A moderator hid this listing. Contact support to change it.');
  }

  private async requireMine(userId: string, itemId: string): Promise<{ shop: ShopRow; item: ItemRow }> {
    const shop = await this.shops.requireOpen(this.db, userId);
    const item = await this.db.orm.public.Item.where({ id: itemId }).first();
    if (!item || item.providerId !== shop.id) throw new NotFoundException('Item not found');
    return { shop, item };
  }

  private async requireCategory(id: string) {
    const category = await this.db.orm.public.Category.where({ id }).first();
    if (!category || !category.isActive) {
      throw new BadRequestException({ message: 'Choose one of the listed categories.', errors: ['categoryId must be an active category'] });
    }
  }

  private async shopSummary(shop: ShopRow): Promise<ItemShopEntity> {
    const location = await this.db.orm.public.ProviderLocation.where({ providerId: shop.id }).first();
    return {
      id: shop.id,
      name: shop.name,
      providerType: shop.providerType,
      logoUrl: shop.imageUrl,
      area: location ? [location.barangay, location.city, location.province].filter(Boolean).join(', ') : '',
      latitude: location ? Number(location.latitude) : null,
      longitude: location ? Number(location.longitude) : null,
      rating: (await shopRatings(this.db, [shop.id])).get(shop.id) ?? null,
    };
  }

  private async toEntity(item: ItemRow, shop?: ItemShopEntity, client: Client = this.db): Promise<ItemEntity> {
    return (await this.toEntities([item], client, shop))[0]!;
  }

  /** Loads categories, photos and blocked dates for many items in three queries. */
  private async toEntities(items: ItemRow[], client: Client = this.db, shop?: ItemShopEntity): Promise<ItemEntity[]> {
    if (items.length === 0) return [];
    const ids = items.map((i) => i.id);
    const [categories, images, blocks] = await Promise.all([
      client.orm.public.Category.where((c) => c.id.in([...new Set(items.map((i) => i.categoryId))])).all(),
      client.orm.public.ItemImage.where((image) => image.itemId.in(ids)).all(),
      client.orm.public.ItemAvailability.where((block) => block.itemId.in(ids)).all(),
    ]);
    return items.map((item) =>
      ItemEntity.from(
        item,
        CategoryEntity.from(categories.find((c) => c.id === item.categoryId)!),
        images.filter((image) => image.itemId === item.id),
        blocks.filter((block) => block.itemId === item.id),
        shop,
      ),
    );
  }
}
