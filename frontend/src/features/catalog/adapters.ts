import type { Item } from '../../shared/types';
import type { Listing } from '../owner/api/items-api';
import type { ListingCard } from './api/discovery';

/**
 * Shows a real listing with the same cards as the sample data. Unavailable and every
 * non-public status read as "unavailable" on cards.
 */
export function listingAsItem(listing: Listing): Item {
  return {
    id: listing.id,
    shopId: listing.shopId,
    categorySlug: listing.category.slug,
    name: listing.name,
    description: listing.description,
    rate: listing.rentalRate,
    rateUnit: listing.rateUnit,
    status: listing.status === 'active' ? 'active' : 'unavailable',
    conditions: listing.conditions,
    deposit: listing.depositAmount,
    createdAt: listing.createdAt,
  };
}

/** A search result, in the shape ItemCard takes. */
export function cardAsItem(card: ListingCard): Pick<Item, 'id' | 'name' | 'categorySlug' | 'rate' | 'rateUnit' | 'status'> {
  return { id: card.id, name: card.name, categorySlug: card.category.slug, rate: card.rentalRate, rateUnit: card.rateUnit, status: card.status };
}

/** A shop card as a map pin. */
export const shopPin = (shop: { id: string; name: string; area: string; latitude: number; longitude: number }) => ({
  id: shop.id,
  name: shop.name,
  area: shop.area,
  lat: shop.latitude,
  lng: shop.longitude,
});
