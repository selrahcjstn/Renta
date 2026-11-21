import { Store } from 'lucide-react';
import { cx } from '../../../shared/lib/cx';
import type { Shop } from '../../../shared/types';
import { CategoryIcon } from '../../../shared/ui/CategoryIcon';

const CATEGORY_ICON: Record<string, string> = {
  cameras: 'camera',
  electronics: 'laptop',
  tools: 'wrench',
  outdoor: 'tent',
  events: 'party-popper',
  vehicles: 'car',
  sports: 'bike',
  clothing: 'shirt',
};

export const iconForCategory = (slug: string) => CATEGORY_ICON[slug] ?? 'package';

/**
 * Neutral branded placeholder for an item with no owner photo (design.md section 13: "No image").
 * It never pretends to be a real photo of the item.
 */
export function ItemThumb({
  categorySlug,
  muted = false,
  className,
  size = 'md',
}: {
  categorySlug: string;
  muted?: boolean;
  className?: string;
  size?: 'md' | 'lg';
}) {
  return (
    <div
      className={cx(
        'relative grid place-items-center overflow-hidden bg-discovery',
        muted && 'grayscale-[0.7] opacity-70',
        className,
      )}
    >
      <div className="absolute -left-6 -top-8 size-28 rounded-full bg-white/50 blur-2xl" aria-hidden />
      <div className="absolute -bottom-10 -right-6 size-32 rounded-full bg-peach/40 blur-2xl" aria-hidden />
      <span
        className={cx(
          'clay-panel relative grid place-items-center rounded-lg text-primary',
          size === 'lg' ? 'size-28' : 'size-16',
        )}
      >
        <CategoryIcon name={iconForCategory(categorySlug)} className={size === 'lg' ? 'size-12' : 'size-7'} />
      </span>
      <span className="sr-only">Item photo unavailable</span>
    </div>
  );
}

export function ShopLogo({ shop, className }: { shop: Shop; className?: string }) {
  const initials = shop.name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <span
      aria-hidden
      className={cx('grid shrink-0 place-items-center font-bold text-white', className)}
      style={{
        background: `linear-gradient(145deg, hsl(${shop.hue} 72% 64%), hsl(${shop.hue} 62% 46%))`,
        boxShadow: `inset 0 2px 2px rgba(255,255,255,0.3), 0 6px 14px hsl(${shop.hue} 60% 40% / 0.25)`,
      }}
    >
      {initials || <Store className="size-1/2" />}
    </span>
  );
}

/** Soft gradient cover with storefront shapes, shown until the owner uploads a storefront photo. */
export function ShopCover({ shop, className }: { shop: Shop; className?: string }) {
  return (
    <div
      aria-hidden
      className={cx('relative overflow-hidden', className)}
      style={{
        background: `linear-gradient(135deg, hsl(${shop.hue} 85% 94%), hsl(${(shop.hue + 40) % 360} 70% 90%))`,
      }}
    >
      <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <circle cx="330" cy="40" r="70" fill="#fff" opacity="0.35" />
        <rect x="40" y="70" width="140" height="90" rx="14" fill="#fff" opacity="0.7" />
        <path d="M32 74 L188 74 L176 48 L44 48 Z" fill={`hsl(${shop.hue} 65% 60%)`} opacity="0.85" />
        <rect x="62" y="96" width="44" height="64" rx="8" fill={`hsl(${shop.hue} 50% 85%)`} />
        <rect x="118" y="96" width="44" height="34" rx="8" fill={`hsl(${shop.hue} 50% 88%)`} />
        <rect x="210" y="100" width="90" height="60" rx="12" fill="#fff" opacity="0.5" />
        <circle cx="350" cy="140" r="26" fill={`hsl(${(shop.hue + 120) % 360} 45% 72%)`} opacity="0.6" />
      </svg>
    </div>
  );
}
