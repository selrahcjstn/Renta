import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { shopRatings } from '../reviews/ratings.js';
import type { UploadedImage } from '../storage/image.js';
import { StorageService } from '../storage/storage.service.js';
import type { CreateShopDto, ShopLocationDto, UpdateShopDto } from './dto/shop.dto.js';
import { ShopEntity, type ShopRow } from './entities/shop.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

/** A shop that still exists for its owner. Deactivated and suspended shops are closed for good. */
const OPEN_STATUSES = new Set(['active', 'paused']);

const coordinates = (location: ShopLocationDto) => ({
  addressLine: location.addressLine,
  barangay: location.barangay ?? null,
  city: location.city,
  province: location.province ?? null,
  latitude: location.latitude.toFixed(6),
  longitude: location.longitude.toFixed(6),
});

/**
 * Provider (shop) profiles (PRD 5.2). MVP rule: one open shop per account; the data model keeps
 * owner_id non-unique so several shops or staff can be added later without a schema change.
 */
@Injectable()
export class ShopsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Opens the user's shop and makes them an owner, in one transaction. */
  async create(userId: string, dto: CreateShopDto): Promise<ShopEntity> {
    return this.prisma.db.transaction(async (tx) => {
      // Lock the account row so two quick submissions cannot both create a shop.
      const user = await tx.orm.public.User.where({ id: userId }).forUpdate().first();
      if (!user || user.status !== 'active') throw new UnauthorizedException();
      if (await this.findOpen(tx, userId)) {
        throw new ConflictException('You already have a shop. You can edit it from your dashboard.');
      }
      const shop = await tx.orm.public.ProviderProfile.create({
        ownerId: userId,
        name: dto.name,
        providerType: dto.providerType,
        description: dto.description ?? null,
        contactEmail: dto.contactEmail ?? null,
        contactPhone: dto.contactPhone ?? null,
        operatingHours: dto.operatingHours ?? null,
        status: 'active',
      });
      await tx.orm.public.ProviderLocation.create({ providerId: shop.id, ...coordinates(dto.location) });
      if (user.role === 'renter') await tx.orm.public.User.where({ id: userId }).update({ role: 'owner' });
      return this.toEntity(tx, shop);
    });
  }

  async mine(userId: string): Promise<ShopEntity> {
    const shop = await this.findOpen(this.prisma.db, userId);
    if (!shop) throw new NotFoundException("You don't have a shop yet.");
    return this.toEntity(this.prisma.db, shop);
  }

  async update(userId: string, dto: UpdateShopDto): Promise<ShopEntity> {
    return this.prisma.db.transaction(async (tx) => {
      const shop = await this.requireOpen(tx, userId);
      const { location, ...fields } = dto;
      const changes = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
      const updated = Object.keys(changes).length
        ? ((await tx.orm.public.ProviderProfile.where({ id: shop.id }).update(changes)) ?? shop)
        : shop;
      if (location) {
        const existing = await tx.orm.public.ProviderLocation.where({ providerId: shop.id }).first();
        if (existing) await tx.orm.public.ProviderLocation.where({ providerId: shop.id }).update(coordinates(location));
        else await tx.orm.public.ProviderLocation.create({ providerId: shop.id, ...coordinates(location) });
      }
      return this.toEntity(tx, updated);
    });
  }

  async setStatus(userId: string, status: 'active' | 'paused'): Promise<ShopEntity> {
    const shop = await this.requireOpen(this.prisma.db, userId);
    const updated = (await this.prisma.db.orm.public.ProviderProfile.where({ id: shop.id }).update({ status })) ?? shop;
    return this.toEntity(this.prisma.db, updated);
  }

  /** Stores the new logo first, then swaps it in and deletes the old file. */
  async setLogo(userId: string, file: UploadedImage | undefined): Promise<ShopEntity> {
    const shop = await this.requireOpen(this.prisma.db, userId);
    const key = await this.storage.saveImage(file, 'shops');
    const updated = (await this.prisma.db.orm.public.ProviderProfile.where({ id: shop.id }).update({ imageUrl: key })) ?? shop;
    await this.storage.remove(shop.imageUrl);
    return this.toEntity(this.prisma.db, updated);
  }

  async removeLogo(userId: string): Promise<ShopEntity> {
    const shop = await this.requireOpen(this.prisma.db, userId);
    const updated = (await this.prisma.db.orm.public.ProviderProfile.where({ id: shop.id }).update({ imageUrl: null })) ?? shop;
    await this.storage.remove(shop.imageUrl);
    return this.toEntity(this.prisma.db, updated);
  }

  /** A public shop page (PRD SHOP-08): only active shops, without the street address. Owners see their own paused shop. */
  async publicById(id: string, viewerId: string | null): Promise<ShopEntity> {
    const shop = await this.prisma.db.orm.public.ProviderProfile.where({ id }).first();
    const isOwner = !!shop && shop.ownerId === viewerId;
    if (!shop || (shop.status !== 'active' && !(isOwner && OPEN_STATUSES.has(shop.status)))) {
      throw new NotFoundException('This shop is not available.');
    }
    const entity = await this.toEntity(this.prisma.db, shop);
    entity.rating = (await shopRatings(this.prisma.db, [shop.id])).get(shop.id) ?? null;
    return isOwner ? entity : entity.toPublic();
  }

  /** The owner's open shop, or a 404 that tells them to create one. Used by the items module too. */
  async requireOpen(client: Client, userId: string): Promise<ShopRow> {
    const shop = await this.findOpen(client, userId);
    if (!shop) throw new NotFoundException("You don't have a shop yet.");
    return shop;
  }

  private async findOpen(client: Client, userId: string): Promise<ShopRow | null> {
    const shops = await client.orm.public.ProviderProfile.where({ ownerId: userId }).all();
    return shops.find((shop) => OPEN_STATUSES.has(shop.status)) ?? null;
  }

  private async toEntity(client: Client, shop: ShopRow): Promise<ShopEntity> {
    const location = await client.orm.public.ProviderLocation.where({ providerId: shop.id }).first();
    return ShopEntity.from(shop, location);
  }
}
