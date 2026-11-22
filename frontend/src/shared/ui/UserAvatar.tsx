import { useState } from 'react';
import { cx } from '../lib/cx';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

/** The user's photo (for example from Google), or their initials on a brand gradient. */
export function UserAvatar({ name, src, className }: { name: string; src: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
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
