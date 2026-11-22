import type { ReactNode } from 'react';
import { EmptyState } from '../../../shared/ui/States';

/** A real shop's public listings. Item listings arrive with the items module; until then, the empty state. */
export function ShopItems({ children }: { shopId: string; children: (items: { count: number; list: ReactNode }) => ReactNode }) {
  return <>{children({ count: 0, list: <EmptyState title="No items listed yet." description="Check back soon." /> })}</>;
}
