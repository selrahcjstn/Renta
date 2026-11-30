import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { api } from '../../../shared/api/client';
import type { RatingSummary } from '../../reviews/api/reviews-api';
import type { Category, RateUnit } from '../../../shared/types';

export type ListingStatus = 'draft' | 'active' | 'unavailable' | 'archived' | 'hidden';

export interface Listing {
  id: string;
  shopId: string;
  category: Category;
  name: string;
  description: string;
  /** Decimal string such as "500.00". Never a float. */
  rentalRate: string;
  rateUnit: RateUnit;
  depositAmount: string | null;
  depositTerms: string | null;
  conditions: string[];
  status: ListingStatus;
  /** `url` is the photo (up to 1600 px); `thumbnailUrl` a 480 px copy for cards and grids. */
  images: { id: string; url: string; thumbnailUrl: string }[];
  blockedPeriods: { id: string; startsAt: string; endsAt: string; reason: string | null }[];
  /** Present on public item pages. */
  shop?: { id: string; name: string; providerType: 'individual' | 'business'; logoUrl: string | null; area: string; latitude: number | null; longitude: number | null; rating?: RatingSummary | null };
  createdAt: string;
  updatedAt: string;
}

export interface ListingInput {
  name: string;
  description: string;
  categoryId: string;
  rentalRate: string;
  rateUnit: RateUnit;
  depositAmount: string | null;
  depositTerms: string | null;
  conditions: string[];
}

export const MY_ITEMS_KEY = ['my-items'] as const;
const itemKey = (id: string) => ['my-items', id] as const;

export function useMyItems() {
  return useQuery({ queryKey: MY_ITEMS_KEY, queryFn: async () => (await api.get<Listing[]>('/shops/mine/items')).data });
}

export function useMyItem(id: string | undefined) {
  return useQuery({
    queryKey: itemKey(id ?? 'new'),
    enabled: !!id,
    queryFn: async () => (await api.get<Listing>(`/shops/mine/items/${id}`)).data,
  });
}

/** Keeps the list and the single-item cache in step after any change. */
export function useStoreListing() {
  const client = useQueryClient();
  return (listing: Listing) => {
    client.setQueryData(itemKey(listing.id), listing);
    client.setQueryData<Listing[]>(MY_ITEMS_KEY, (list) => {
      if (!list) return list;
      return list.some((l) => l.id === listing.id) ? list.map((l) => (l.id === listing.id ? listing : l)) : [listing, ...list];
    });
  };
}

const base = (id: string) => `/shops/mine/items/${id}`;

export const createListing = async (input: ListingInput & { status?: 'draft' | 'active' }) => (await api.post<Listing>('/shops/mine/items', input)).data;
export const updateListing = async (id: string, input: Partial<ListingInput>) => (await api.patch<Listing>(base(id), input)).data;
export const setListingStatus = async (id: string, status: Exclude<ListingStatus, 'hidden'>) => (await api.patch<Listing>(`${base(id)}/status`, { status })).data;
export const removeListingImage = async (id: string, imageId: string) => (await api.delete<Listing>(`${base(id)}/images/${imageId}`)).data;
export const reorderListingImages = async (id: string, imageIds: string[]) => (await api.patch<Listing>(`${base(id)}/images/order`, { imageIds })).data;
export const blockListingDates = async (id: string, block: { startsAt: string; endsAt: string; reason: string | null }) =>
  (await api.post<Listing>(`${base(id)}/blocks`, block)).data;
export const unblockListingDates = async (id: string, blockId: string) => (await api.delete<Listing>(`${base(id)}/blocks/${blockId}`)).data;

export async function addListingImage(id: string, file: File): Promise<Listing> {
  const form = new FormData();
  form.append('file', file);
  return (await api.post<Listing>(`${base(id)}/images`, form)).data;
}

/** A public item page. Null when the item does not exist or is not public. */
export function usePublicListing(id: string, enabled = true) {
  return useQuery({
    queryKey: ['item', id],
    enabled,
    retry: false,
    queryFn: async (): Promise<Listing | null> => {
      try {
        return (await api.get<Listing>(`/items/${encodeURIComponent(id)}`)).data;
      } catch (error) {
        if (axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 400)) return null;
        throw error;
      }
    },
  });
}

/** A shop's public listings. */
export function useShopListings(shopId: string) {
  return useQuery({ queryKey: ['shop-items', shopId], queryFn: async () => (await api.get<Listing[]>(`/shops/${encodeURIComponent(shopId)}/items`)).data });
}
