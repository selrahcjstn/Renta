import { cx } from '../lib/cx';

/** The Renta mark: a soft clay tile with the R, plus the wordmark. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cx('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id="renta-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f45b61" />
          <stop offset="1" stopColor="#d93440" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#renta-mark)" />
      <rect x="3" y="3" width="58" height="30" rx="15" fill="#fff" opacity="0.12" />
      <path
        d="M22 47V17h12.5c6.4 0 10.5 3.7 10.5 9.3 0 4.2-2.3 7.3-6 8.6L46 47h-7.6l-6.4-11.4H29V47zm7-17.6h5.2c2.6 0 4-1.3 4-3.4s-1.4-3.4-4-3.4H29z"
        fill="#fff"
      />
    </svg>
  );
}

export function BrandLogo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <BrandMark className="size-9 drop-shadow-[0_6px_10px_rgba(217,52,64,0.25)]" />
      <span className="flex flex-col leading-none">
        <span className="text-h4 font-bold tracking-tight text-ink">Renta</span>
        {tagline && (
          <span className="mt-1 text-caption text-ink-soft">Find. Rent. Connect.</span>
        )}
      </span>
    </span>
  );
}
