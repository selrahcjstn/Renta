import mapArt from '../../../assets/map/discovery-map.svg';
import pinSelectedArt from '../../../assets/map/map-pin-selected.svg';
import pinArt from '../../../assets/map/map-pin.svg';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { NO_INSETS, type Insets, type MapProps } from './map-props';

/** The area the illustrated map covers. Pins are placed by their real coordinates inside it. */
const BOUNDS = { north: 14.95, south: 14.8, west: 120.73, east: 120.92 };

function project(lat: number, lng: number) {
  return {
    x: ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100,
    y: ((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * 100,
  };
}

/** Places a point inside the area left free by the floating controls. */
const place = ({ x, y }: { x: number; y: number }, insets: Insets) => ({
  left: `calc(${insets.left}px + ${x / 100} * (100% - ${insets.left + insets.right}px))`,
  // Pins stand about 44px above their point, so the free area starts that much lower.
  top: `calc(${insets.top + 44}px + ${y / 100} * (100% - ${insets.top + 44 + insets.bottom}px))`,
});

const inside = ({ x, y }: { x: number; y: number }) => x >= 2 && x <= 98 && y >= 2 && y <= 98;

/**
 * The built-in stylised map, used when no MapTiler key is set, WebGL is missing or the key is
 * rejected. Each pin is a real button with the shop's name; the list view stays the accessible
 * alternative.
 */
export function IllustratedMap({ shops, selectedId, onSelect, className, interactive = true, insets = NO_INSETS }: MapProps) {
  const { location } = useLocationContext();
  const me = project(location.lat, location.lng);

  return (
    <div className={cx('relative overflow-hidden bg-[#f3eefa]', className)}>
      <img src={mapArt} alt="" draggable={false} className="absolute inset-0 size-full select-none object-fill" />

      {inside(me) && (
        <span
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={place(me, insets)}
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
            style={place(point, insets)}
          >
            {pin}
          </button>
        ) : (
          <span key={shop.id} className="absolute -translate-x-1/2 -translate-y-full" style={place(point, insets)}>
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
