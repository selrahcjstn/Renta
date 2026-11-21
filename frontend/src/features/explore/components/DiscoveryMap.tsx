import mapArt from '../../../assets/map/discovery-map.svg';
import pinSelectedArt from '../../../assets/map/map-pin-selected.svg';
import pinArt from '../../../assets/map/map-pin.svg';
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
      <img src={mapArt} alt="" draggable={false} className="absolute inset-0 size-full select-none object-fill" />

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
          <img
            src={selected ? pinSelectedArt : pinArt}
            alt=""
            draggable={false}
            className={cx('drop-shadow-[0_6px_8px_rgba(201,47,58,0.35)] transition-transform duration-200 ease-bounce', selected ? 'size-12 -translate-y-1' : 'size-9')}
          />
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
