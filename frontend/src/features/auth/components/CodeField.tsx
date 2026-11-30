import { useEffect, useId, useState } from 'react';
import { cx } from '../../../shared/lib/cx';

const LENGTH = 6;

/**
 * Six boxes for an emailed code. One real input lies invisibly over the boxes, so typing, pasting
 * ("482 913" works), phone autofill and screen readers all see a single field. Keeps digits only.
 */
export function CodeField({ value, onChange, error }: { value: string; onChange: (code: string) => void; error?: string }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  // The box the next digit goes in; the last box once all six are filled.
  const active = Math.min(value.length, LENGTH - 1);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-semibold text-ink">
        6-digit code
      </label>
      <div className="relative">
        <div className="grid grid-cols-6 gap-2 sm:gap-3" aria-hidden>
          {Array.from({ length: LENGTH }, (_, i) => {
            const current = focused && i === active;
            return (
              <div
                key={i}
                data-testid="code-box"
                className={cx(
                  'grid h-14 place-items-center rounded-md border bg-surface text-h2 font-semibold text-ink transition-[border-color,box-shadow] sm:h-16',
                  error ? 'border-danger' : current ? 'border-primary' : value[i] ? 'border-ink-muted' : 'border-line',
                  current && 'shadow-[0_0_0_4px_rgba(233,67,75,0.14)]',
                )}
              >
                {value[i] ?? (current && <span className="h-7 w-0.5 animate-pulse rounded-full bg-primary" />)}
              </div>
            );
          })}
        </div>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, LENGTH))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Digits always go on the end, wherever the box was clicked.
          onSelect={(e) => e.currentTarget.setSelectionRange(value.length, value.length)}
          className="absolute inset-0 size-full cursor-text opacity-0"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-caption font-medium text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** The server sends at most one code email a minute per account. */
export const RESEND_SECONDS = 60;

/** Seconds left before "send a new code" works again, and a way to start the wait over. */
export function useResendWait(): [number, () => void] {
  const [wait, setWait] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  return [wait, () => setWait(RESEND_SECONDS)];
}

/** "Didn't get it? … send a new code", disabled during the wait. */
export function ResendCode({ wait, onResend }: { wait: number; onResend: () => void }) {
  return (
    <p className="mt-6 text-center text-body text-ink-soft">
      Didn&apos;t get it? Check your spam folder, or{' '}
      <button type="button" onClick={onResend} disabled={wait > 0} className="font-semibold text-primary-dark hover:underline disabled:text-ink-muted disabled:no-underline">
        {wait > 0 ? `send a new code in ${wait}s` : 'send a new code'}
      </button>
    </p>
  );
}
