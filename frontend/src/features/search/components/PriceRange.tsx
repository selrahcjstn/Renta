import { useState, type KeyboardEvent } from 'react';
import { cx } from '../../../shared/lib/cx';
import { MONEY_RULE, toCentavos } from '../../../shared/lib/money';

interface PriceRangeProps {
  min: string | null;
  max: string | null;
  onChange: (range: { min: string | null; max: string | null }) => void;
}

/**
 * Lowest and highest rate (PRD DISC-07). Applied on Enter or when leaving a field, and only when
 * both amounts are valid and in order, so a half-typed number never starts a search.
 */
export function PriceRange({ min, max, onChange }: PriceRangeProps) {
  const [low, setLow] = useState(min ?? '');
  const [high, setHigh] = useState(max ?? '');
  // Follow the URL when it changes elsewhere (e.g. "Clear filters") without remounting and losing focus.
  const [applied, setApplied] = useState({ min, max });
  if (applied.min !== min || applied.max !== max) {
    setApplied({ min, max });
    setLow(min ?? '');
    setHigh(max ?? '');
  }
  const lowValid = low.trim() === '' || MONEY_RULE.test(low.trim());
  const highValid = high.trim() === '' || MONEY_RULE.test(high.trim());
  const ordered = !lowValid || !highValid || !low.trim() || !high.trim() || toCentavos(low.trim()) <= toCentavos(high.trim());
  const error = !lowValid || !highValid ? 'Enter amounts such as 500.' : !ordered ? 'The lowest rate is above the highest.' : null;

  const apply = () => {
    if (error) return;
    const next = { min: low.trim() || null, max: high.trim() || null };
    if (next.min !== min || next.max !== max) onChange(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') apply();
  };

  const field = (label: string, value: string, set: (v: string) => void, invalid: boolean) => (
    <span className="relative flex items-center">
      <span aria-hidden className="pointer-events-none absolute left-3 text-label text-ink-muted">
        ₱
      </span>
      <input
        aria-label={label}
        inputMode="decimal"
        placeholder={label === 'Lowest rate' ? 'Min' : 'Max'}
        value={value}
        onChange={(e) => set(e.target.value)}
        onBlur={apply}
        onKeyDown={onKeyDown}
        aria-invalid={invalid || undefined}
        aria-describedby={error ? 'price-error' : undefined}
        className={cx(
          'tabular min-h-11 w-24 rounded-sm border bg-surface pl-7 pr-2 text-label font-semibold text-ink placeholder:font-normal placeholder:text-ink-muted',
          invalid ? 'border-danger' : 'border-line',
        )}
      />
    </span>
  );

  return (
    <div role="group" aria-label="Price range" className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        {field('Lowest rate', low, setLow, !lowValid || !ordered)}
        <span aria-hidden className="text-ink-muted">
          –
        </span>
        {field('Highest rate', high, setHigh, !highValid || !ordered)}
      </div>
      {error && (
        <p id="price-error" className="text-caption text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
