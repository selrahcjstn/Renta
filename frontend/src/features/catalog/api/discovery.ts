import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { LatLng } from '../../../shared/lib/geo';
import type { Category, RateUnit } from '../../../shared/types';
import type { RatingSummary } from '../../reviews/api/reviews-api';

/** A shop as search results and the map show it (GET /api/shops). No street address or contacts. */
export interface ShopCard {
  id: string;
  name: string;
  providerType: 'individual' | 'business';
  description: string | null;
  logoUrl: string | null;
  area: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  activeListings: number;
  /** From real reviews only; null until the shop has one. */
  rating: RatingSummary | null;
  createdAt: string;
}

/** A listing as search results show it (GET /api/items). */
export interface ListingCard {
  id: string;
  name: string;
  rentalRate: string;
  rateUnit: RateUnit;
  status: 'active' | 'unavailable';
  category: Category;
  coverUrl: string | null;
  shop: { id: string; name: string; area: string; logoUrl: string | null; latitude: number; longitude: number };
  distanceKm: number | null;
  createdAt: string;
}

export interface Page<T> {
  results: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type ItemSort = 'relevance' | 'distance' | 'price' | 'newest';

export interface ItemSearch {
  q?: string;
  category?: string | null;
  sort?: ItemSort;
  availableOnly?: boolean;
  minRate?: string | null;
  maxRate?: string | null;
  radiusKm?: number;
  pageSize?: number;
}

export interface ShopSearch {
  q?: string;
  radiusKm?: number;
  pageSize?: number;
}

/**
 * About 10 m of precision: enough for distances that match the rest of the app, without sending
 * a GPS position's full precision.
 */
const near = (from: LatLng) => ({ lat: Math.round(from.lat * 1e4) / 1e4, lng: Math.round(from.lng * 1e4) / 1e4 });

/** Drops empty values so the query string and the cache key carry only real filters. */
function clean(params: Record<string, string | number | boolean | null | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false));
}

async function fetchPage<T>(url: string, params: Record<string, unknown>): Promise<Page<T>> {
  const { data } = await api.get<Page<T>>(url, { params });
  if (!data || !Array.isArray(data.results)) throw new Error('Unexpected search response');
  return data;
}

/** GET /api/items, a page at a time ("Show more" loads the next one). */
export function useItemSearch(search: ItemSearch, from: LatLng) {
  const params = clean({ ...search, ...near(from) });
  return useInfiniteQuery({
    queryKey: ['discovery', 'items', params],
    queryFn: ({ pageParam }) => fetchPage<ListingCard>('/items', { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** GET /api/shops, nearest first. */
export function useShopSearch(search: ShopSearch, from: LatLng, enabled = true) {
  const params = clean({ ...search, ...near(from) });
  return useQuery({
    queryKey: ['discovery', 'shops', params],
    enabled,
    queryFn: () => fetchPage<ShopCard>('/shops', params),
    placeholderData: keepPreviousData,
  });
}
