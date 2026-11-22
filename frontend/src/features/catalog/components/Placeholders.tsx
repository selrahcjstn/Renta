import { Store } from 'lucide-react';
import storefrontArt from '../../../assets/illustrations/storefront.svg';
import { cx } from '../../../shared/lib/cx';
import { mediaUrl } from '../../../shared/lib/media';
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
  photoUrl,
  muted = false,
  className,
  size = 'md',
}: {
  categorySlug: string;
  /** The owner's photo (a /uploads/… path). Without one, a branded placeholder is shown. */
  photoUrl?: string | null;
  muted?: boolean;
  className?: string;
  size?: 'md' | 'lg';
}) {
  const url = mediaUrl(photoUrl);
  if (url) {
    return (
      <div className={cx('relative overflow-hidden bg-canvas', muted && 'grayscale-[0.7] opacity-70', className)}>
        <img src={url} alt="" loading="lazy" draggable={false} className="size-full select-none object-cover" />
      </div>
    );
  }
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

/** Sample shops carry a hue; any other shop gets a stable one from its id. */
interface ShopLook {
  id: string;
  name: string;
  hue?: number;
}

const hueOf = (shop: ShopLook) => shop.hue ?? hueFrom(shop.id);

/** Initials on the sample shop's own colour (real shops use ShopBadge with their logo). */
export function ShopLogo({ shop, className }: { shop: ShopLook; className?: string }) {
  const hue = hueOf(shop);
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
        background: `linear-gradient(145deg, hsl(${hue} 72% 64%), hsl(${hue} 62% 46%))`,
        boxShadow: `inset 0 2px 2px rgba(255,255,255,0.3), 0 6px 14px hsl(${hue} 60% 40% / 0.25)`,
      }}
    >
      {initials || <Store className="size-1/2" />}
    </span>
  );
}

/** Soft gradient cover with storefront shapes, shown until shops can upload a cover photo. */
export function ShopCover({ shop, className }: { shop: ShopLook; className?: string }) {
  return <HueCover hue={hueOf(shop)} className={className} />;
}

/** A stable hue (0–359) from any id, so a real shop always gets the same cover colours. */
export function hueFrom(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

/** Soft gradient cover with storefront shapes, shown until shops can upload a cover photo. */
export function HueCover({ hue, className }: { hue: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cx('relative overflow-hidden', className)}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 85% 94%), hsl(${(hue + 40) % 360} 70% 90%))` }}
    >
      <img src={storefrontArt} alt="" draggable={false} className="absolute inset-0 size-full select-none object-cover object-bottom" />
    </div>
  );
}
