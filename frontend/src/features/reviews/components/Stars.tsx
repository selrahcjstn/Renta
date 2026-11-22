import { Star } from 'lucide-react';
import { useId } from 'react';
import { cx } from '../../../shared/lib/cx';

/** A rating shown as five stars, with the number for screen readers. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-0.5', className)} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cx('size-4', n <= rating ? 'fill-accent text-accent' : 'text-line')} />
      ))}
    </span>
  );
}

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/**
 * Choosing a rating: five radio buttons styled as stars, so it works with a keyboard and a screen
 * reader like any radio group.
 */
export function StarInput({ value, onChange, error }: { value: number; onChange: (rating: number) => void; error?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-label font-semibold text-ink">Your rating</legend>
      <div className="mt-1.5 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded-md p-1 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/30">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={`${n} star${n === 1 ? '' : 's'}, ${LABELS[n]}`} />
            <Star aria-hidden className={cx('size-8 transition-colors', n <= value ? 'fill-accent text-accent' : 'text-line hover:text-accent/60')} />
          </label>
        ))}
        {value > 0 && <span className="ml-2 text-body font-semibold text-ink-soft">{LABELS[value]}</span>}
      </div>
      {error && <p className="mt-1 text-caption font-medium text-danger-ink">{error}</p>}
    </fieldset>
  );
}
