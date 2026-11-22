import { CONVERSATIONS, ITEMS, RENTALS, SHOPS } from '../../mocks/sample-data';
import { distanceKm, type LatLng } from '../../shared/lib/geo';
import type { Shop } from '../../shared/types';

/** Read helpers over the sample data, still used by sample pages (messages, rentals, the landing demo). */

export const getShop = (id: string) => SHOPS.find((s) => s.id === id);
export const getItem = (id: string) => ITEMS.find((i) => i.id === id);
export const itemsOfShop = (shopId: string) => ITEMS.filter((i) => i.shopId === shopId);
export const getRental = (id: string) => RENTALS.find((r) => r.id === id);
export const getConversation = (id: string) => CONVERSATIONS.find((c) => c.id === id);
export const conversationForShop = (shopId: string) =>
  CONVERSATIONS.find((c) => c.shopId === shopId);
export const unreadCount = () => CONVERSATIONS.reduce((sum, c) => sum + c.unread, 0);

export function shopDistance(shop: Shop, from: LatLng): number {
  return distanceKm(from, { lat: shop.lat, lng: shop.lng });
}
