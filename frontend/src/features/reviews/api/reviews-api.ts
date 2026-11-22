import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';

/** A shop's rating from real reviews only; null until it has one (design.md 10.7). */
export interface RatingSummary {
  average: string;
  count: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  /** First name and last initial, e.g. "Ana R.". */
  authorName: string;
  itemName: string;
  createdAt: string;
}

interface ShopReviewsPage {
  rating: RatingSummary | null;
  reviews: Review[];
  hasMore: boolean;
}

export interface RentalReview {
  canReview: boolean;
  review: Review | null;
}

const keys = {
  shop: (id: string) => ['reviews', 'shop', id] as const,
  rental: (id: string) => ['reviews', 'rental', id] as const,
};

/** GET /api/shops/:id/reviews, newest first, 10 at a time. Public. */
export function useShopReviews(shopId: string) {
  return useInfiniteQuery({
    queryKey: keys.shop(shopId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => (await api.get<ShopReviewsPage>(`/shops/${encodeURIComponent(shopId)}/reviews`, { params: { before: pageParam } })).data,
    getNextPageParam: (page) => (page.hasMore ? page.reviews.at(-1)?.id : undefined),
  });
}

export function useRentalReview(requestId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.rental(requestId),
    enabled,
    queryFn: async () => (await api.get<RentalReview>(`/rental-requests/${encodeURIComponent(requestId)}/review`)).data,
  });
}

export function useCreateReview(requestId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: { rating: number; comment: string | null }) =>
      (await api.post<RentalReview>(`/rental-requests/${encodeURIComponent(requestId)}/review`, body)).data,
    onSuccess: (result) => {
      client.setQueryData(keys.rental(requestId), result);
      void client.invalidateQueries({ queryKey: ['reviews', 'shop'] });
    },
  });
}
