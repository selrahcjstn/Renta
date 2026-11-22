import { useState } from 'react';
import { cx } from '../lib/cx';
import { mediaUrl } from '../lib/media';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

/** The user's photo (for example from Google), or their initials on a brand gradient. */
export function UserAvatar({ name, src, className }: { name: string; src: string | null; className?: string }) {
  // Remember which URL failed, so a new photo is tried again.
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const url = mediaUrl(src);
  if (url && url !== brokenUrl) {
    return (
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBrokenUrl(url)}
        className={cx('shrink-0 rounded-full object-cover ring-2 ring-white', className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cx('grid shrink-0 place-items-center rounded-full bg-brand font-bold text-white ring-2 ring-white', className)}
    >
      {initials(name) || '?'}
    </span>
  );
}
