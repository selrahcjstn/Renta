import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name (design.md section 14). */
  label: string;
  icon: ReactNode;
  tone?: 'surface' | 'glass' | 'plain' | 'brand';
}

const tones = {
  surface: 'border border-line bg-surface text-ink hover:shadow-card',
  glass: 'glass-panel text-ink',
  plain: 'text-ink-soft hover:bg-primary-tint hover:text-primary-dark',
  brand: 'clay-button',
};

/** 44px touch target, 14px radius (design.md 10.3). */
export function IconButton({
  label,
  icon,
  tone = 'surface',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-[transform,background-color,box-shadow,color] duration-200 ease-standard active:scale-95 disabled:opacity-50',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
