import { CONVERSATIONS, ITEMS, RENTALS, SHOPS } from '../../mocks/sample-data';
import { distanceKm, type LatLng } from '../../shared/lib/geo';
import type { Item, Shop } from '../../shared/types';

/** Read helpers over the sample data. They become API queries when the listing endpoints land. */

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

export function shopsByDistance(from: LatLng, radiusKm = Infinity) {
  return SHOPS.map((shop) => ({ shop, km: shopDistance(shop, from) }))
    .filter(({ km }) => km <= radiusKm)
    .sort((a, b) => a.km - b.km);
}

export type SortKey = 'relevance' | 'distance' | 'price';

export interface ItemQuery {
  text: string;
  category: string | null;
  sort: SortKey;
  from: LatLng;
  availableOnly: boolean;
}

export interface ItemResult {
  item: Item;
  shop: Shop;
  km: number;
}

/** Keyword search over item name, description, shop name and category (PRD DISC-03/04/05/08). */
export function searchItems(query: ItemQuery): ItemResult[] {
  const words = query.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results: (ItemResult & { score: number })[] = [];
  for (const item of ITEMS) {
    const shop = getShop(item.shopId);
    if (!shop) continue;
    if (query.category && item.categorySlug !== query.category) continue;
    if (query.availableOnly && item.status !== 'active') continue;
    const haystack = `${item.name} ${item.description} ${shop.name} ${item.categorySlug}`.toLowerCase();
    if (!words.every((w) => haystack.includes(w))) continue;
    const score = words.reduce((s, w) => s + (item.name.toLowerCase().includes(w) ? 2 : 1), 0);
    results.push({ item, shop, km: shopDistance(shop, query.from), score });
  }
  const byPrice = (r: ItemResult) => Number(r.item.rate);
  results.sort((a, b) => {
    if (query.sort === 'distance') return a.km - b.km;
    // Sorting only orders the list; amounts shown to the user stay exact strings.
    if (query.sort === 'price') return byPrice(a) - byPrice(b);
    return b.score - a.score || a.km - b.km;
  });
  return results;
}

export function recentItems(limit = 6) {
  return [...ITEMS]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
