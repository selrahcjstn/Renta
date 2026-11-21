import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from '../lib/cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const base =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-standard disabled:cursor-not-allowed disabled:opacity-55';

const variants: Record<Variant, string> = {
  primary: 'clay-button',
  secondary:
    'border border-line bg-surface text-ink hover:-translate-y-0.5 hover:border-[#e2dce8] hover:shadow-card active:translate-y-px',
  ghost: 'text-ink-soft hover:bg-primary-tint hover:text-primary-dark',
  danger:
    'border border-danger/25 bg-danger-tint text-danger-ink hover:bg-danger hover:text-white',
};

const sizes: Record<Size, string> = {
  md: 'min-h-12 rounded-md px-5 text-body-lg',
  sm: 'min-h-11 rounded-sm px-4 text-label',
};

export function buttonClass(
  variant: Variant = 'primary',
  size: Size = 'md',
  block = false,
) {
  return cx(base, variants[variant], sizes[size], block && 'w-full');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant,
  size,
  block,
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClass(variant, size, block), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  icon?: ReactNode;
}

export function ButtonLink({
  variant,
  size,
  block,
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cx(buttonClass(variant, size, block), className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
