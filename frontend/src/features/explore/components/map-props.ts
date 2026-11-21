import type { Shop } from '../../../shared/types';

/** Shared by the live and the illustrated map, so callers never care which one renders. */
export interface MapProps {
  shops: Shop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
  /** Compact previews skip the pin buttons and act as one link. */
  interactive?: boolean;
}
