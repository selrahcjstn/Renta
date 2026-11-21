import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: ReactNode;
}

/** Category and filter chip (design.md 10.5): neutral by default, light brand tint when selected. */
export function Chip({ selected = false, icon, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-label font-semibold transition-[background-color,border-color,color,box-shadow] duration-200 ease-standard',
        selected
          ? 'border-primary/30 bg-primary-tint text-primary-dark shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_4px_10px_rgba(233,67,75,0.12)]'
          : 'border-line bg-surface text-ink-soft hover:border-[#e2dce8] hover:text-ink',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
