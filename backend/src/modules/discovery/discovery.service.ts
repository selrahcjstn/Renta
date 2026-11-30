import { Injectable } from '@nestjs/common';
import { param } from '@prisma/orm-postgres/relational-core/expression';
import { toMoneyString } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoryEntity } from '../categories/entities/category.entity.js';
import { cardImage } from '../items/entities/item.entity.js';
import { shopRatings } from '../reviews/ratings.js';
import type { ItemSearchDto, ShopSearchDto } from './dto/search.dto.js';
import type { ListingCardEntity, ListingPageEntity, ShopPageEntity } from './entities/cards.entity.js';

type Db = PrismaService['db'];

const DEFAULT_PAGE_SIZE = 24;
const roundKm = (km: number) => Math.round(km * 100) / 100;

/** Values for a raw query. Null needs its type spelled out, so every value is typed here. */
const text = (value: string | null | undefined) => param(value ?? null, { codecId: 'pg/text@1' });
const float = (value: number | null | undefined) => param(value ?? null, { codecId: 'pg/float8@1' });
const bool = (value: boolean) => param(value, { codecId: 'pg/bool@1' });
const int = (value: number) => param(value, { codecId: 'pg/int4@1' });
/** The search words, lower-cased and single-spaced, for string_to_array: '' means none. Every one must match. */
const words = (q: string | undefined) => text((q ?? '').toLowerCase().split(/\s+/).filter(Boolean).join(' '));

const nullable = (codecId: string) => ({ codecId, nullable: true });

/**
 * Active shops with a map pin, their public area, and their distance from p.lat/p.lng (null without
 * one; the same haversine as common/geo.ts). Shared by both searches; spliced into a query that
 * defines a CTE named p.
 */
const openShops = (db: Db) =>
  db.raw.sql`
    SELECT s.id, s.name, s.provider_type, s.description, s.image_url, s.created_at,
           l.latitude::float8 AS latitude, l.longitude::float8 AS longitude,
           concat_ws(', ', nullif(l.barangay, ''), nullif(l.city, ''), nullif(l.province, '')) AS area,
           CASE WHEN p.lat IS NULL THEN NULL ELSE
             2 * 6371 * asin(sqrt(
               power(sin(radians(l.latitude::float8 - p.lat) / 2), 2) +
               cos(radians(p.lat)) * cos(radians(l.latitude::float8)) * power(sin(radians(l.longitude::float8 - p.lng) / 2), 2)
             ))
           END AS distance_km
    FROM provider_profiles s
    JOIN provider_locations l ON l.provider_id = s.id
    CROSS JOIN p
    WHERE s.status = 'active'
  `.returnsRow({
    id: 'pg/uuid@1',
    name: 'pg/text@1',
    provider_type: 'pg/text@1',
    description: nullable('pg/text@1'),
    image_url: nullable('pg/text@1'),
    created_at: 'pg/timestamptz-date@1',
    latitude: 'pg/float8@1',
    longitude: 'pg/float8@1',
    area: 'pg/text@1',
    distance_km: nullable('pg/float8@1'),
  });

/**
 * Search and discovery (PRD 5.4, 5.5). Only active shops with a map pin, and their published items,
 * are visible. Filtering, distance, relevance, sorting and paging all happen in one SQL query each,
 * so nothing is loaded that isn't on the page.
 */
@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async searchShops(query: ShopSearchDto): Promise<ShopPageEntity> {
    const db = this.prisma.db;
    const { page, pageSize, offset } = this.paging(query);
    const origin = this.origin(query);
    const byDistance = (query.sort ?? 'distance') === 'distance' && origin !== null;
    const rows = await db.query(
      db.raw.sql`
        WITH p AS (
          SELECT ${float(origin?.lat)}::float8 AS lat, ${float(origin?.lng)}::float8 AS lng,
                 ${float(origin ? query.radiusKm : null)}::float8 AS radius, string_to_array(${words(query.q)}::text, ' ') AS words
        ),
        shops AS (${openShops(db)})
        SELECT s.id, s.name, s.provider_type, s.description, s.image_url, s.area, s.latitude, s.longitude, s.distance_km, s.created_at,
               count(*) OVER () AS total
        FROM shops s CROSS JOIN p
        WHERE (p.radius IS NULL OR s.distance_km <= p.radius)
          AND NOT EXISTS (SELECT 1 FROM unnest(p.words) w WHERE strpos(lower(s.name || ' ' || s.area), w) = 0)
        ORDER BY CASE WHEN ${bool(byDistance)} THEN s.distance_km END, lower(s.name), s.name, s.id
        LIMIT ${int(pageSize)} OFFSET ${int(offset)}
      `
        .returnsRow({
          id: 'pg/uuid@1',
          name: 'pg/text@1',
          provider_type: 'pg/text@1',
          description: nullable('pg/text@1'),
          image_url: nullable('pg/text@1'),
          area: 'pg/text@1',
          latitude: 'pg/float8@1',
          longitude: 'pg/float8@1',
          distance_km: nullable('pg/float8@1'),
          created_at: 'pg/timestamptz-date@1',
          total: 'pg/int8number@1',
        })
        .build(),
    );
    const ids = rows.map((r) => r.id as string);
    const [active, ratings] = await Promise.all([
      ids.length ? db.orm.public.Item.where((i) => i.providerId.in(ids)).where({ status: 'active' }).all() : [],
      shopRatings(db, ids),
    ]);
    return {
      results: rows.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        providerType: r.provider_type as string,
        description: r.description as string | null,
        logoUrl: r.image_url as string | null,
        area: r.area as string,
        latitude: r.latitude as number,
        longitude: r.longitude as number,
        distanceKm: r.distance_km === null ? null : roundKm(r.distance_km as number),
        activeListings: active.filter((i) => i.providerId === r.id).length,
        rating: ratings.get(r.id as string) ?? null,
        createdAt: r.created_at as Date,
      })),
      total: (rows[0]?.total as number | undefined) ?? 0,
      page,
      pageSize,
    };
  }

  async searchItems(query: ItemSearchDto): Promise<ListingPageEntity> {
    const db = this.prisma.db;
    const { page, pageSize, offset } = this.paging(query);
    const origin = this.origin(query);
    // "Nearest first" needs a location; without one it means best match.
    const requested = query.sort ?? 'relevance';
    const sort = requested === 'distance' && !origin ? 'relevance' : requested;
    const rows = await db.query(
      db.raw.sql`
        WITH p AS (
          SELECT ${float(origin?.lat)}::float8 AS lat, ${float(origin?.lng)}::float8 AS lng,
                 ${float(origin ? query.radiusKm : null)}::float8 AS radius, string_to_array(${words(query.q)}::text, ' ') AS words,
                 ${text(query.category)}::text AS category, ${text(query.minRate)}::numeric AS min_rate,
                 ${text(query.maxRate)}::numeric AS max_rate, ${bool(query.availableOnly ?? false)}::bool AS available_only,
                 ${text(sort)}::text AS sort
        ),
        shops AS (${openShops(db)}),
        matches AS (
          SELECT i.id, i.name, i.rental_rate, i.rate_unit, i.status, i.category_id, i.created_at,
                 s.id AS shop_id, s.name AS shop_name, s.area, s.image_url, s.latitude, s.longitude, s.distance_km,
                 -- Every word must appear somewhere; a match in the item name counts most.
                 (SELECT coalesce(sum(
                    (CASE WHEN strpos(lower(i.name), w) > 0 THEN 3 ELSE 0 END) +
                    (CASE WHEN strpos(lower(c.name), w) > 0 THEN 2 ELSE 0 END) +
                    (CASE WHEN strpos(lower(s.name), w) > 0 THEN 1 ELSE 0 END) +
                    (CASE WHEN strpos(lower(i.description), w) > 0 THEN 1 ELSE 0 END)), 0)
                  FROM unnest(p.words) w) AS score
          FROM items i
          JOIN shops s ON s.id = i.provider_id
          JOIN categories c ON c.id = i.category_id
          CROSS JOIN p
          WHERE (i.status = 'active' OR (i.status = 'unavailable' AND NOT p.available_only))
            AND (p.category IS NULL OR c.slug = p.category)
            AND (p.radius IS NULL OR s.distance_km <= p.radius)
            AND (p.min_rate IS NULL OR i.rental_rate >= p.min_rate)
            AND (p.max_rate IS NULL OR i.rental_rate <= p.max_rate)
            AND NOT EXISTS (
              SELECT 1 FROM unnest(p.words) w
              WHERE strpos(lower(i.name), w) = 0 AND strpos(lower(c.name), w) = 0
                AND strpos(lower(s.name), w) = 0 AND strpos(lower(i.description), w) = 0
            )
        )
        SELECT m.*, count(*) OVER () AS total
        FROM matches m CROSS JOIN p
        ORDER BY
          CASE WHEN p.sort = 'price' THEN m.rental_rate END,
          CASE WHEN p.sort = 'price' THEN coalesce(m.distance_km, 0) END,
          CASE WHEN p.sort = 'relevance' THEN m.score END DESC,
          CASE WHEN p.sort IN ('distance', 'relevance') THEN m.distance_km END,
          CASE WHEN p.sort <> 'price' THEN m.created_at END DESC,
          m.id
        LIMIT ${int(pageSize)} OFFSET ${int(offset)}
      `
        .returnsRow({
          id: 'pg/uuid@1',
          name: 'pg/text@1',
          rental_rate: 'pg/numeric@1',
          rate_unit: 'pg/text@1',
          status: 'pg/text@1',
          category_id: 'pg/uuid@1',
          created_at: 'pg/timestamptz-date@1',
          shop_id: 'pg/uuid@1',
          shop_name: 'pg/text@1',
          area: 'pg/text@1',
          image_url: nullable('pg/text@1'),
          latitude: 'pg/float8@1',
          longitude: 'pg/float8@1',
          distance_km: nullable('pg/float8@1'),
          score: 'pg/int8number@1',
          total: 'pg/int8number@1',
        })
        .build(),
    );
    const categoryIds = [...new Set(rows.map((r) => r.category_id as string))];
    const categories = categoryIds.length ? await db.orm.public.Category.where((c) => c.id.in(categoryIds)).all() : [];
    const results: ListingCardEntity[] = rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      rentalRate: toMoneyString(r.rental_rate as string),
      rateUnit: r.rate_unit as string,
      status: r.status as string,
      category: CategoryEntity.from(categories.find((c) => c.id === r.category_id)!),
      coverUrl: null,
      shop: { id: r.shop_id as string, name: r.shop_name as string, area: r.area as string, logoUrl: r.image_url as string | null, latitude: r.latitude as number, longitude: r.longitude as number },
      distanceKm: r.distance_km === null ? null : roundKm(r.distance_km as number),
      createdAt: r.created_at as Date,
    }));
    await this.attachCovers(results);
    return { results, total: (rows[0]?.total as number | undefined) ?? 0, page, pageSize };
  }

  private origin(query: { lat?: number; lng?: number }) {
    return query.lat !== undefined && query.lng !== undefined ? { lat: query.lat, lng: query.lng } : null;
  }

  private paging(query: { page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    return { page, pageSize, offset: (page - 1) * pageSize };
  }

  /** The first photo of each listing on the page, card-sized, in one query. */
  private async attachCovers(cards: ListingCardEntity[]) {
    if (cards.length === 0) return;
    const images = await this.prisma.db.orm.public.ItemImage.where((image) => image.itemId.in(cards.map((c) => c.id))).all();
    for (const card of cards) {
      const first = images.filter((i) => i.itemId === card.id).sort((a, b) => a.sortOrder - b.sortOrder)[0];
      card.coverUrl = first ? cardImage(first) : null;
    }
  }
}
