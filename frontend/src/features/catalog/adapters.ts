import type { Item } from '../../shared/types';
import type { Listing } from '../owner/api/items-api';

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
