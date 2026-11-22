import { useEffect, useRef } from 'react';
import pinSelectedArt from '../../../assets/map/map-pin-selected.svg';
import pinArt from '../../../assets/map/map-pin.svg';
import { cx } from '../../../shared/lib/cx';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { AttributionControl, LngLatBounds, MapLibreMap, Marker, NavigationControl, styleUrl } from '../../../shared/map/maplibre';
import { NO_INSETS, fitInsets, type MapProps } from './map-props';

/** Height of a map pin in px; it stands above the point it marks. */
const PIN_HEIGHT = 44;

const PIN = 'block drop-shadow-[0_6px_8px_rgba(201,47,58,0.35)] transition-[width,height] duration-200 ease-bounce';

interface LiveMapProps extends MapProps {
  apiKey: string;
  /** Called when the map cannot load (rejected key, network, no WebGL), so the caller can fall back. */
  onFail: () => void;
}

interface PinEntry {
  marker: Marker;
  element: HTMLElement;
  image: HTMLImageElement;
}

/**
 * The real map (MapLibre GL + MapTiler tiles). Shop pins are HTML buttons, so they stay keyboard
 * and screen-reader friendly. The renter's own position is shown only to them (PRD LOC-08).
 * Default export so it can be lazy-loaded: maplibre-gl only downloads when a map is shown.
 */
export default function LiveMap({ shops, selectedId, onSelect, className, interactive = true, insets = NO_INSETS, apiKey, onFail }: LiveMapProps) {
  const { location } = useLocationContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinsRef = useRef(new Map<string, PinEntry>());
  const meRef = useRef<Marker | null>(null);
  const startRef = useRef(location);
  const onSelectRef = useRef(onSelect);
  const onFailRef = useRef(onFail);

  useEffect(() => {
    onSelectRef.current = onSelect;
    onFailRef.current = onFail;
  });

  // Create the map once per key / mode.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: styleUrl(apiKey),
        center: [startRef.current.lng, startRef.current.lat],
        zoom: 11.3,
        interactive,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      onFailRef.current();
      return;
    }
    map.on('error', (event) => {
      const status = (event.error as { status?: number } | undefined)?.status;
      // A rejected key or blocked origin means no tiles at all: switch to the illustrated map.
      if (status === 401 || status === 403 || !map.isStyleLoaded()) {
        if (!map.loaded()) onFailRef.current();
      }
    });
    // Attribution must stay visible; compact previews put it top-right, clear of their caption.
    map.addControl(new AttributionControl({ compact: true }), interactive ? 'bottom-right' : 'top-right');
    if (interactive) {
      map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
      map.touchZoomRotate.disableRotation();
    }
    mapRef.current = map;
    const pins = pinsRef.current;
    return () => {
      map.remove();
      mapRef.current = null;
      meRef.current = null;
      pins.clear();
    };
  }, [apiKey, interactive]);

  // Shop pins: add, remove and restyle as the list or the selection changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const pins = pinsRef.current;
    const wanted = new Set(shops.map((s) => s.id));
    for (const [id, entry] of pins) {
      if (!wanted.has(id)) {
        entry.marker.remove();
        pins.delete(id);
      }
    }
    for (const shop of shops) {
      let entry = pins.get(shop.id);
      if (!entry) {
        const element = document.createElement(interactive ? 'button' : 'span');
        const image = document.createElement('img');
        image.alt = '';
        image.draggable = false;
        element.appendChild(image);
        if (interactive) {
          (element as HTMLButtonElement).type = 'button';
          element.setAttribute('aria-label', `${shop.name}, ${shop.area}`);
          element.className = 'cursor-pointer rounded-full p-1 outline-none focus-visible:ring-4 focus-visible:ring-primary/40';
          element.addEventListener('click', (e) => {
            e.stopPropagation();
            onSelectRef.current(shop.id);
          });
        }
        const marker = new Marker({ element, anchor: 'bottom' }).setLngLat([shop.lng, shop.lat]).addTo(map);
        entry = { marker, element, image };
        pins.set(shop.id, entry);
      }
      const selected = shop.id === selectedId;
      entry.image.src = selected ? pinSelectedArt : pinArt;
      entry.image.className = cx(PIN, selected ? 'size-12' : 'size-9');
      entry.element.style.zIndex = selected ? '2' : '1';
      if (interactive) entry.element.setAttribute('aria-pressed', String(selected));
    }
  }, [shops, selectedId, interactive]);

  // Frame every listed shop plus the renter's area, clear of the floating search and navigation.
  // The pins stay clear of the floating controls (the insets), scaled down when the window is small.
  const shopKey = shops.map((s) => s.id).join(',');
  const insetKey = `${insets.top},${insets.right},${insets.bottom},${insets.left}`;
  const insetsRef = useRef(insets);
  const frame = useRef<() => void>(() => undefined);
  useEffect(() => {
    insetsRef.current = insets;
    frame.current = () => {
      const map = mapRef.current;
      const container = containerRef.current;
      if (!map || !container) return;
      // Nothing to frame: show the renter's own area.
      if (shops.length === 0) return void map.jumpTo({ center: [location.lng, location.lat], zoom: 11 });
      const bounds = new LngLatBounds([location.lng, location.lat], [location.lng, location.lat]);
      for (const shop of shops) bounds.extend([shop.lng, shop.lat]);
      // Pins hang above their point, so leave room for a pin's height at the top.
      const padding = fitInsets({ ...insets, top: insets.top + PIN_HEIGHT }, container.clientWidth, container.clientHeight);
      map.fitBounds(bounds, { padding, maxZoom: 13.5, duration: 0 });
    };
  });
  // Refit when the set of shops or the free space changes, not on every selection.
  useEffect(() => frame.current(), [shopKey, insetKey]);
  // And when the window is resized.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => frame.current(), 150);
    });
    observer.observe(container);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  // Bring the selected shop into view, above the preview card.
  useEffect(() => {
    const map = mapRef.current;
    const shop = shops.find((s) => s.id === selectedId);
    // Centre it in the free space between the controls above and the preview card below.
    const { top, bottom } = insetsRef.current;
    if (map && shop && interactive) map.easeTo({ center: [shop.lng, shop.lat], offset: [0, (top - bottom) / 2 - 60], duration: 600 });
  }, [selectedId, shops, interactive]);

  // The renter's selected area or GPS position, visible only on their own screen.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let me = meRef.current;
    if (!me) {
      const dot = document.createElement('span');
      dot.setAttribute('role', 'img');
      dot.className = 'relative block size-4 rounded-full border-[3px] border-white bg-[#5b7cfa] shadow-[0_0_0_8px_rgba(91,124,250,0.18),0_2px_8px_rgba(60,90,220,0.45)]';
      me = new Marker({ element: dot }).setLngLat([location.lng, location.lat]).addTo(map);
      meRef.current = me;
    }
    me.getElement().setAttribute('aria-label', location.source === 'gps' ? 'Your location' : `Selected area: ${location.label}`);
    me.setLngLat([location.lng, location.lat]);
    if (location !== startRef.current) map.easeTo({ center: [location.lng, location.lat], duration: 700 });
  }, [location]);

  return (
    <div className={cx('live-map relative isolate overflow-hidden bg-[#f3eefa]', interactive && 'live-map-raised', className)}>
      {/* maplibre-gl.css makes the container position: relative, so size it explicitly. */}
      <div ref={containerRef} className="size-full" />
    </div>
  );
}
