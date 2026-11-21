import logoMark from '../../assets/brand/logo-mark.svg';
import { cx } from '../lib/cx';

/** The Renta mark: a soft clay tile with the R. */
export function BrandMark({ className }: { className?: string }) {
  return <img src={logoMark} alt="" className={cx('shrink-0', className)} />;
}

export function BrandLogo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <BrandMark className="size-9 drop-shadow-[0_6px_10px_rgba(217,52,64,0.25)]" />
      <span className="flex flex-col leading-none">
        <span className="text-h4 font-bold tracking-tight text-ink">Renta</span>
        {tagline && <span className="mt-1 text-caption text-ink-soft">Find. Rent. Connect.</span>}
      </span>
    </span>
  );
}
