import { Decimal } from '../../common/money.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

type Client = Pick<PrismaService['db'], 'orm'>;

/** A shop's rating from real reviews only (design.md 10.7); null until it has one. */
export interface RatingSummary {
  /** One decimal, as text: "4.5". */
  average: string;
  count: number;
}

export function summarize(ratings: number[]): RatingSummary | null {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((total, r) => total.plus(r), new Decimal(0));
  return { average: sum.dividedBy(ratings.length).toFixed(1), count: ratings.length };
}

/** Rating summaries for many shops in one query, from visible reviews. Shops without any are left out. */
export async function shopRatings(client: Client, shopIds: string[]): Promise<Map<string, RatingSummary>> {
  const result = new Map<string, RatingSummary>();
  if (shopIds.length === 0) return result;
  const reviews = await client.orm.public.Review.where((r) => r.providerId.in(shopIds))
    .where((r) => r.hiddenAt.isNull())
    .all();
  for (const id of shopIds) {
    const summary = summarize(reviews.filter((r) => r.providerId === id).map((r) => r.rating));
    if (summary) result.set(id, summary);
  }
  return result;
}
