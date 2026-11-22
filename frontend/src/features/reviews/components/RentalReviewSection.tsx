import { useState, type FormEvent } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { formatDate } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui/Button';
import { TextArea } from '../../../shared/ui/TextArea';
import { useToast } from '../../../shared/ui/Toast';
import { useCreateReview, useRentalReview, type Review } from '../api/reviews-api';
import { StarInput, Stars } from './Stars';

const COMMENT_MAX = 1000;

/**
 * After a completed rental: the renter's review form, or the review once written (PRD REP-01,
 * REP-02). The owner sees the review the renter left, if any.
 */
export function RentalReviewSection({ requestId, shopName, role }: { requestId: string; shopName: string; role: 'renter' | 'owner' }) {
  const query = useRentalReview(requestId, true);
  if (!query.data) return null;
  const { canReview, review } = query.data;
  if (review) return <ReviewCard review={review} title={role === 'renter' ? 'Your review' : 'Review from the renter'} />;
  if (!canReview) return null;
  return <ReviewForm requestId={requestId} shopName={shopName} />;
}

function ReviewCard({ review, title }: { review: Review; title: string }) {
  return (
    <section className="surface-card p-5" aria-labelledby="review-title">
      <h2 id="review-title" className="text-h4 font-semibold">
        {title}
      </h2>
      <Stars rating={review.rating} className="mt-2" />
      {review.comment && <p className="mt-2 whitespace-pre-line text-body text-ink">{review.comment}</p>}
      <p className="tabular mt-2 text-caption text-ink-soft">
        {review.authorName} · {formatDate(review.createdAt)}
      </p>
    </section>
  );
}

function ReviewForm({ requestId, shopName }: { requestId: string; shopName: string }) {
  const toast = useToast();
  const create = useCreateReview(requestId);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState<string | undefined>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (rating === 0) return setRatingError('Choose from 1 to 5 stars.');
    if (comment.length > COMMENT_MAX) return setError(`Keep the review under ${COMMENT_MAX} characters.`);
    try {
      await create.mutateAsync({ rating, comment: comment.trim() || null });
      toast.show('Thanks for your review!');
    } catch (e) {
      setError(parseApiError(e).message);
    }
  }

  return (
    <section className="clay-panel rounded-xl p-5" aria-labelledby="review-form-title">
      <h2 id="review-form-title" className="text-h4 font-semibold">
        How was renting from {shopName}?
      </h2>
      <p className="mt-1 text-body text-ink-soft">Your review helps other renters. It is public and shows your first name and initial.</p>
      <form noValidate onSubmit={(e) => void submit(e)} className="mt-4 flex flex-col gap-4">
        <StarInput
          value={rating}
          onChange={(n) => {
            setRating(n);
            setRatingError(undefined);
          }}
          error={ratingError}
        />
        <TextArea label="Your review (optional)" rows={3} maxChars={COMMENT_MAX} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well? Anything others should know?" />
        {error && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
            {error}
          </p>
        )}
        <Button type="submit" loading={create.isPending}>
          Post review
        </Button>
      </form>
    </section>
  );
}
