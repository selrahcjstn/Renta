import { useId, type TextareaHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  error?: string;
  hint?: string;
  /** Shows "used / max" under the field. */
  maxChars?: number;
}

/** Multi-line text with a visible label, helper or error text and an optional character count. */
export function TextArea({ label, error, hint, maxChars, className, value, rows = 4, ...rest }: TextAreaProps) {
  const id = useId();
  const length = typeof value === 'string' ? value.length : 0;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-label font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={cx(
          'w-full resize-y rounded-md border bg-surface px-4 py-3 text-body-lg text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted focus:border-primary focus:shadow-[0_0_0_4px_rgba(233,67,75,0.14)]',
          error ? 'border-danger' : 'border-line',
        )}
        {...rest}
      />
      <div className="flex justify-between gap-3 text-caption">
        {error ? (
          <p id={`${id}-error`} className="font-medium text-danger-ink">{error}</p>
        ) : (
          <p id={`${id}-hint`} className="text-ink-soft">{hint}</p>
        )}
        {maxChars && (
          <span className={cx('tabular shrink-0', length > maxChars ? 'font-semibold text-danger-ink' : 'text-ink-muted')}>
            {length}/{maxChars}
          </span>
        )}
      </div>
    </div>
  );
}
