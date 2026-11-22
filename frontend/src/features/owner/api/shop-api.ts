import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { api } from '../../../shared/api/client';
import type { RatingSummary } from '../../reviews/api/reviews-api';

export interface ShopLocation {
  addressLine: string;
  barangay: string | null;
  city: string;
  province: string | null;
  latitude: number;
  longitude: number;
  /** "Barangay, City, Province": what the public sees. */
  area: string;
}

export interface MyShop {
  id: string;
  name: string;
  providerType: 'individual' | 'business';
  description: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  logoUrl: string | null;
  operatingHours: string | null;
  status: 'active' | 'paused' | 'deactivated' | 'suspended';
  location: ShopLocation | null;
  /** On the public shop page only, from real reviews. */
  rating?: RatingSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopInput {
  name: string;
  providerType: 'individual' | 'business';
  description: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  operatingHours: string | null;
  location: Omit<ShopLocation, 'area'>;
}

export const MY_SHOP_KEY = ['my-shop'] as const;

/** The signed-in user's shop, or null when they have not opened one. Pass false while signed out. */
export function useMyShop(enabled = true) {
  return useQuery({
    queryKey: MY_SHOP_KEY,
    enabled,
    queryFn: async (): Promise<MyShop | null> => {
      try {
        return (await api.get<MyShop>('/shops/mine')).data;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
      }
    },
  });
}

/** Puts a fresh copy of my shop into the cache after any change. */
export function useSetMyShop() {
  const client = useQueryClient();
  return (shop: MyShop) => client.setQueryData(MY_SHOP_KEY, shop);
}

export const createShop = async (input: ShopInput) => (await api.post<MyShop>('/shops', input)).data;
export const updateShop = async (input: Partial<ShopInput>) => (await api.patch<MyShop>('/shops/mine', input)).data;
export const setShopStatus = async (status: 'active' | 'paused') => (await api.patch<MyShop>('/shops/mine/status', { status })).data;
export const removeShopLogo = async () => (await api.delete<MyShop>('/shops/mine/logo')).data;

export async function uploadShopLogo(file: File): Promise<MyShop> {
  const form = new FormData();
  form.append('file', file);
  return (await api.post<MyShop>('/shops/mine/logo', form)).data;
}

/** A public shop page. Null when the shop does not exist or is not public. */
export function usePublicShop(id: string, enabled = true) {
  return useQuery({
    queryKey: ['shop', id],
    enabled,
    retry: false,
    queryFn: async (): Promise<MyShop | null> => {
      try {
        return (await api.get<MyShop>(`/shops/${encodeURIComponent(id)}`)).data;
      } catch (error) {
        if (axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 400)) return null;
        throw error;
      }
    },
  });
}
