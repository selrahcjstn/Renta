/** What a pin needs: API shop cards and the landing demo shops both fit. */
export interface MapShop {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
}

/** Shared by the live and the illustrated map, so callers never care which one renders. */
export interface MapProps {
  shops: MapShop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
  /** Compact previews skip the pin buttons and act as one link. */
  interactive?: boolean;
  /** Space (px) covered by floating controls on each side; pins are kept clear of it. */
  insets?: Insets;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSETS: Insets = { top: 24, right: 24, bottom: 24, left: 24 };

/**
 * Shrinks the insets when the map is too small for them, so at least `keep` of each side stays
 * free for pins. Without this, a short window leaves almost no room and the map zooms right in.
 */
export function fitInsets(insets: Insets, width: number, height: number, keep = 0.4): Insets {
  const scale = (a: number, b: number, size: number) => {
    const free = size - a - b;
    const min = size * keep;
    if (free >= min || a + b === 0) return [a, b];
    const factor = Math.max(0, size - min) / (a + b);
    return [Math.floor(a * factor), Math.floor(b * factor)];
  };
  const [top, bottom] = scale(insets.top, insets.bottom, height);
  const [left, right] = scale(insets.left, insets.right, width);
  return { top: top!, bottom: bottom!, left: left!, right: right! };
}
