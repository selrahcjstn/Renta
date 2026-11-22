import { formatDate } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { useShopReviews } from '../api/reviews-api';
import { Stars } from './Stars';

/** A shop's written reviews with its average (design.md 12.5). */
export function ShopReviews({ shopId }: { shopId: string }) {
  const query = useShopReviews(shopId);
  if (query.isError) return <ErrorState description="We couldn't load the reviews." onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-40" />;
  const rating = query.data.pages[0]?.rating ?? null;
  const reviews = query.data.pages.flatMap((page) => page.reviews);
  if (!rating || reviews.length === 0) {
    return <EmptyState pose="thinking" title="No reviews yet" description="Reviews appear here once renters complete rentals with this shop." />;
  }

  return (
    <div className="flex flex-col gap-4 md:max-w-2xl">
      <div className="clay-panel flex items-center gap-4 rounded-xl p-4">
        <span className="tabular text-h1 font-bold text-ink">{rating.average}</span>
        <span>
          <Stars rating={Math.round(Number(rating.average))} />
          <span className="block text-caption text-ink-soft">
            from {rating.count} {rating.count === 1 ? 'review' : 'reviews'}
          </span>
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {reviews.map((review) => (
          <li key={review.id} className="surface-card p-4">
            <div className="flex items-center gap-2">
              <Stars rating={review.rating} />
              <span className="tabular ml-auto text-caption text-ink-muted">{formatDate(review.createdAt)}</span>
            </div>
            {review.comment && <p className="mt-2 whitespace-pre-line text-body text-ink">{review.comment}</p>}
            <p className="mt-2 text-caption text-ink-soft">
              {review.authorName} · rented {review.itemName}
            </p>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <Button variant="secondary" className="self-center" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          Show more reviews
        </Button>
      )}
    </div>
  );
}
