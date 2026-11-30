import { Injectable } from '@nestjs/common';
import { distanceKm, type LatLng } from '../../common/geo.js';
import { Decimal, toMoneyString } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoryEntity } from '../categories/entities/category.entity.js';
import { cardImage } from '../items/entities/item.entity.js';
import { shopRatings } from '../reviews/ratings.js';
import type { ItemSearchDto, ShopSearchDto } from './dto/search.dto.js';
import type { ListingCardEntity, ListingPageEntity, ShopCardEntity, ShopPageEntity } from './entities/cards.entity.js';

const PUBLIC_ITEM_STATUSES = ['active', 'unavailable'];
const DEFAULT_PAGE_SIZE = 24;

interface OpenShop extends ShopCardEntity {
  searchText: string;
}

const words = (text: string | undefined) => (text ?? '').toLowerCase().split(/\s+/).filter(Boolean);
const roundKm = (km: number) => Math.round(km * 100) / 100;

function paginate<T>(rows: T[], page = 1, pageSize = DEFAULT_PAGE_SIZE) {
  const start = (page - 1) * pageSize;
  return { results: rows.slice(start, start + pageSize), total: rows.length, page, pageSize };
}

/**
 * Search and discovery (PRD 5.4, 5.5). Only active shops and their published items are visible.
 * Distances are approximate (haversine from the shop's public pin). Filtering happens in memory,
 * which is fine at MVP scale; a PostGIS query can replace `openShops` without changing the API.
 */
@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async searchShops(query: ShopSearchDto): Promise<ShopPageEntity> {
    const origin = this.origin(query);
    const terms = words(query.q);
    let shops = (await this.openShops(origin)).filter((shop) => terms.every((t) => shop.searchText.includes(t)));
    if (origin && query.radiusKm) shops = shops.filter((shop) => shop.distanceKm! <= query.radiusKm!);
    const byDistance = (query.sort ?? 'distance') === 'distance' && origin;
    shops.sort((a, b) => (byDistance ? a.distanceKm! - b.distanceKm! : a.name.localeCompare(b.name)));
    return paginate(shops.map(({ searchText: _searchText, ...card }) => card), query.page, query.pageSize);
  }

  async searchItems(query: ItemSearchDto): Promise<ListingPageEntity> {
    const origin = this.origin(query);
    const shops = new Map((await this.openShops(origin)).map((shop) => [shop.id, shop]));
    if (shops.size === 0) return paginate([], query.page, query.pageSize);

    const db = this.prisma.db.orm.public;
    const statuses = query.availableOnly ? ['active'] : PUBLIC_ITEM_STATUSES;
    const [items, categories] = await Promise.all([
      db.Item.where((item) => item.providerId.in([...shops.keys()])).where((item) => item.status.in(statuses)).all(),
      db.Category.all(),
    ]);
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const wanted = query.category ? categories.find((c) => c.slug === query.category) : undefined;
    if (query.category && !wanted) return paginate([], query.page, query.pageSize);

    const min = query.minRate ? new Decimal(query.minRate) : null;
    const max = query.maxRate ? new Decimal(query.maxRate) : null;
    const terms = words(query.q);
    const matches: { card: ListingCardEntity; score: number; rate: Decimal }[] = [];
    for (const item of items) {
      const shop = shops.get(item.providerId)!;
      const category = categoryById.get(item.categoryId);
      if (!category || (wanted && category.id !== wanted.id)) continue;
      if (origin && query.radiusKm && shop.distanceKm! > query.radiusKm) continue;
      const rate = new Decimal(item.rentalRate);
      if ((min && rate.lt(min)) || (max && rate.gt(max))) continue;
      const fields = { name: item.name.toLowerCase(), category: category.name.toLowerCase(), shop: shop.name.toLowerCase(), description: item.description.toLowerCase() };
      // Every word must appear somewhere; matches in the name count most.
      let score = 0;
      if (!terms.every((t) => {
        const hit = (fields.name.includes(t) ? 3 : 0) + (fields.category.includes(t) ? 2 : 0) + (fields.shop.includes(t) ? 1 : 0) + (fields.description.includes(t) ? 1 : 0);
        score += hit;
        return hit > 0;
      })) continue;
      matches.push({
        rate,
        score,
        card: {
          id: item.id,
          name: item.name,
          rentalRate: toMoneyString(item.rentalRate),
          rateUnit: item.rateUnit,
          status: item.status,
          category: CategoryEntity.from(category),
          coverUrl: null,
          shop: { id: shop.id, name: shop.name, area: shop.area, logoUrl: shop.logoUrl, latitude: shop.latitude, longitude: shop.longitude },
          distanceKm: shop.distanceKm,
          createdAt: item.createdAt,
        },
      });
    }

    const sort = query.sort ?? 'relevance';
    const newest = (a: ListingCardEntity, b: ListingCardEntity) => b.createdAt.getTime() - a.createdAt.getTime();
    const nearest = (a: ListingCardEntity, b: ListingCardEntity) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
    matches.sort((a, b) => {
      if (sort === 'price') return a.rate.cmp(b.rate) || nearest(a.card, b.card);
      if (sort === 'newest') return newest(a.card, b.card);
      if (sort === 'distance' && origin) return nearest(a.card, b.card) || newest(a.card, b.card);
      // Relevance: best text match first, then nearest (or newest without a location).
      return b.score - a.score || (origin ? nearest(a.card, b.card) : 0) || newest(a.card, b.card);
    });

    const page = paginate(matches.map((m) => m.card), query.page, query.pageSize);
    await this.attachCovers(page.results);
    return page;
  }

  private origin(query: { lat?: number; lng?: number }): LatLng | null {
    return query.lat !== undefined && query.lng !== undefined ? { lat: query.lat, lng: query.lng } : null;
  }

  /** Active shops with a map pin, their public area, distance and count of requestable items. */
  private async openShops(origin: LatLng | null): Promise<OpenShop[]> {
    const db = this.prisma.db.orm.public;
    const shops = await db.ProviderProfile.where({ status: 'active' }).all();
    if (shops.length === 0) return [];
    const ids = shops.map((s) => s.id);
    const [locations, active, ratings] = await Promise.all([
      db.ProviderLocation.where((l) => l.providerId.in(ids)).all(),
      db.Item.where((i) => i.providerId.in(ids)).where({ status: 'active' }).all(),
      shopRatings(this.prisma.db, ids),
    ]);
    const locationByShop = new Map(locations.map((l) => [l.providerId, l]));
    const result: OpenShop[] = [];
    for (const shop of shops) {
      const location = locationByShop.get(shop.id);
      if (!location) continue; // no pin, nothing to show on a map or measure from
      const latitude = Number(location.latitude);
      const longitude = Number(location.longitude);
      const area = [location.barangay, location.city, location.province].filter(Boolean).join(', ');
      result.push({
        id: shop.id,
        name: shop.name,
        providerType: shop.providerType,
        description: shop.description,
        logoUrl: shop.imageUrl,
        area,
        latitude,
        longitude,
        distanceKm: origin ? roundKm(distanceKm(origin, { lat: latitude, lng: longitude })) : null,
        activeListings: active.filter((i) => i.providerId === shop.id).length,
        rating: ratings.get(shop.id) ?? null,
        createdAt: shop.createdAt,
        searchText: `${shop.name} ${area}`.toLowerCase(),
      });
    }
    return result;
  }

  /** The first photo of each listing on the page, in one query. */
  private async attachCovers(cards: ListingCardEntity[]) {
    if (cards.length === 0) return;
    const images = await this.prisma.db.orm.public.ItemImage.where((image) => image.itemId.in(cards.map((c) => c.id))).all();
    for (const card of cards) {
      const first = images.filter((i) => i.itemId === card.id).sort((a, b) => a.sortOrder - b.sortOrder)[0];
      card.coverUrl = first ? cardImage(first) : null;
    }
  }
}
