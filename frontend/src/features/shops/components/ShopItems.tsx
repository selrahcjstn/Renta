import type { ReactNode } from 'react';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { listingAsItem } from '../../catalog/adapters';
import { ItemCard } from '../../catalog/components/ItemCard';
import { useShopListings } from '../../owner/api/items-api';

/** A real shop's public listings, handed to the page as a count and a ready-made grid. */
export function ShopItems({ shopId, shopName, children }: { shopId: string; shopName: string; children: (items: { count: number; list: ReactNode }) => ReactNode }) {
  const listings = useShopListings(shopId);
  if (listings.isPending) {
    return (
      <>
        {children({
          count: 0,
          list: (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              <Skeleton className="h-72 rounded-xl" />
              <Skeleton className="h-72 rounded-xl" />
            </div>
          ),
        })}
      </>
    );
  }
  if (listings.isError) {
    return <>{children({ count: 0, list: <ErrorState title="Couldn't load this shop's items." onRetry={() => void listings.refetch()} /> })}</>;
  }
  const list =
    listings.data.length === 0 ? (
      <EmptyState title="No items listed yet." description="Check back soon." />
    ) : (
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {listings.data.map((listing) => (
          <ItemCard key={listing.id} item={listingAsItem(listing)} shop={{ name: shopName }} photoUrl={listing.images[0]?.thumbnailUrl} />
        ))}
      </div>
    );
  return <>{children({ count: listings.data.length, list })}</>;
}
