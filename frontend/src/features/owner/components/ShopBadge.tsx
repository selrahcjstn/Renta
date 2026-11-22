import { Store } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../../../shared/lib/cx';
import { mediaUrl } from '../../../shared/lib/media';

/** A shop's logo, or a clay tile with its initials when it has none. */
export function ShopBadge({ name, logoUrl, className }: { name: string; logoUrl: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const url = mediaUrl(logoUrl);
  if (url && url !== broken) {
    return <img src={url} alt="" onError={() => setBroken(url)} className={cx('shrink-0 bg-white object-cover', className)} />;
  }
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <span aria-hidden className={cx('grid shrink-0 place-items-center bg-brand font-bold text-white shadow-[inset_0_2px_2px_rgba(255,255,255,0.3)]', className)}>
      {initials || <Store className="size-1/2" />}
    </span>
  );
}
