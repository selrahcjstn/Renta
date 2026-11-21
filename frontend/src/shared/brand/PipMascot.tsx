import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';

/** Poses from docs/design.md section 8.3. Each is a file in src/assets/pip/. */
export type PipPose =
  | 'default'
  | 'discovering'
  | 'searching'
  | 'thinking'
  | 'excited'
  | 'success'
  | 'waiting'
  | 'error'
  | 'empty'
  | 'sleepy';

/** Head-only drawings exist for these poses (src/assets/pip/pip-avatar-*.svg). */
export type PipAvatarPose = 'default' | 'excited' | 'thinking';

const files = import.meta.glob<string>('../../assets/pip/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
});

export function pipUrl(name: string): string {
  const found = files[`../../assets/pip/${name}.svg`];
  if (!found) throw new Error(`Missing Pip asset: ${name}.svg`);
  return found;
}

interface PipMascotProps {
  pose?: PipPose;
  /** Gentle float on top of the blink, tail sway and wave drawn into the file. */
  float?: boolean;
  /** Describe Pip only when the drawing carries meaning; otherwise it is decoration (alt=""). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Pip the Fox, Renta's guide. The drawings are SVG files with clay-like shading; motion inside
 * them stops under reduced-motion settings. Never the only way a status is communicated.
 */
export function PipMascot({ pose = 'default', float = true, label, className, style }: PipMascotProps) {
  return (
    <img
      src={pipUrl(`pip-${pose}`)}
      alt={label ?? ''}
      draggable={false}
      className={cx('select-none', float && 'animate-float', className)}
      style={style}
    />
  );
}

export function PipAvatar({ pose = 'default', className }: { pose?: PipAvatarPose; className?: string }) {
  return <img src={pipUrl(`pip-avatar-${pose}`)} alt="" draggable={false} className={cx('select-none', className)} />;
}
