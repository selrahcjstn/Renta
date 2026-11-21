import { useLocationContext } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import type { Shop } from '../../../shared/types';

/** The area the illustrated map covers. Pins are placed by their real coordinates inside it. */
const BOUNDS = { north: 14.95, south: 14.8, west: 120.73, east: 120.92 };

function project(lat: number, lng: number) {
  return {
    x: ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100,
    y: ((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * 100,
  };
}

const inside = ({ x, y }: { x: number; y: number }) => x >= 2 && x <= 98 && y >= 2 && y <= 98;

interface DiscoveryMapProps {
  shops: Shop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
  /** Compact previews skip the pin buttons and act as one link. */
  interactive?: boolean;
}

/**
 * A stylised map until a map provider is chosen (PRD open decision 4). Each pin is a real button
 * with the shop's name, and the list view stays available as the accessible alternative.
 */
export function DiscoveryMap({ shops, selectedId, onSelect, className, interactive = true }: DiscoveryMapProps) {
  const { location } = useLocationContext();
  const me = project(location.lat, location.lng);

  return (
    <div className={cx('relative overflow-hidden bg-[#f3eefa]', className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id="map-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f7f3fc" />
            <stop offset="1" stopColor="#fdf1ee" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#map-land)" />
        <path d="M0 30 C18 26 22 44 40 42 C58 40 62 22 80 26 C90 28 95 34 100 33 L100 0 L0 0 Z" fill="#efe9fa" />
        <path d="M60 100 C62 84 74 78 84 80 C92 82 96 76 100 72 L100 100 Z" fill="#e3f3ea" />
        <path d="M6 70 C14 64 22 70 24 78 C26 86 16 92 8 88 C2 85 0 76 6 70 Z" fill="#e3f3ea" />
        <path d="M-2 56 C14 52 22 62 34 60 C48 58 52 70 66 68 C80 66 86 56 102 58" stroke="#cfe0fb" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <g stroke="#ffffff" strokeLinecap="round" fill="none">
          <path d="M0 46 C30 48 52 34 100 40" strokeWidth="2.2" />
          <path d="M28 0 C34 30 30 62 44 100" strokeWidth="2.2" />
          <path d="M72 0 C66 28 74 60 66 100" strokeWidth="1.6" />
          <path d="M0 82 C30 76 62 90 100 84" strokeWidth="1.4" />
          <path d="M50 40 L88 70" strokeWidth="1.2" />
        </g>
        <g stroke="#e6def0" strokeWidth="0.4" fill="none">
          <path d="M0 20 H100 M0 64 H100 M14 0 V100 M58 0 V100 M86 0 V100" />
        </g>
      </svg>

      {inside(me) && (
        <span
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${me.x}%`, top: `${me.y}%` }}
          aria-label={location.source === 'gps' ? 'Your location' : `Selected area: ${location.label}`}
          role="img"
        >
          <span className="absolute inset-0 -m-3 animate-ping rounded-full bg-[#6b8cff]/25" aria-hidden />
          <span className="relative block size-4 rounded-full border-[3px] border-white bg-[#5b7cfa] shadow-[0_2px_8px_rgba(60,90,220,0.45)]" />
        </span>
      )}

      {shops.map((shop) => {
        const point = project(shop.lat, shop.lng);
        if (!inside(point)) return null;
        const selected = shop.id === selectedId;
        const pin = (
          <svg viewBox="0 0 40 48" className={cx('drop-shadow-[0_6px_8px_rgba(201,47,58,0.35)] transition-transform duration-200 ease-bounce', selected ? 'size-12 -translate-y-1' : 'size-9')} aria-hidden>
            <path d="M20 2 C10 2 3 9.5 3 19 C3 31 20 46 20 46 C20 46 37 31 37 19 C37 9.5 30 2 20 2 Z" fill={selected ? '#c92f3a' : '#e9434b'} />
            <path d="M11 11 C13.5 8 17 6.8 20.5 7" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <circle cx="20" cy="19" r="7" fill="#fff" />
          </svg>
        );
        return interactive ? (
          <button
            key={shop.id}
            type="button"
            onClick={() => onSelect(shop.id)}
            aria-pressed={selected}
            aria-label={`${shop.name}, ${shop.area}`}
            className="absolute z-20 grid -translate-x-1/2 -translate-y-full place-items-center rounded-full p-1"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
          >
            {pin}
          </button>
        ) : (
          <span key={shop.id} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${point.x}%`, top: `${point.y}%` }}>
            {pin}
          </span>
        );
      })}

      <p className={cx('absolute left-3 rounded-full bg-white/70 px-2 py-0.5 text-micro text-ink-soft', interactive ? 'bottom-24 md:bottom-3' : 'bottom-2')}>
        Illustrative map · locations approximate
      </p>
    </div>
  );
}
