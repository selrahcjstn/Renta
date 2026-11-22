import { useEffect, useRef } from 'react';
import pinArt from '../../../assets/map/map-pin-selected.svg';
import { AttributionControl, MapLibreMap, Marker, NavigationControl, styleUrl } from '../../../shared/map/maplibre';

export interface Point {
  latitude: number;
  longitude: number;
}

interface LivePinMapProps {
  apiKey: string;
  value: Point;
  onChange: (point: Point) => void;
  onFail: () => void;
}

/**
 * A map with one draggable pin. Click anywhere or drag the pin to place the shop. Default export
 * so it can be lazy-loaded with maplibre-gl.
 */
export default function LivePinMap({ apiKey, value, onChange, onFail }: LivePinMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const latest = useRef({ onChange, onFail, value });

  useEffect(() => {
    latest.current = { onChange, onFail, value };
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const start = latest.current.value;
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        container: element,
        style: styleUrl(apiKey),
        center: [start.longitude, start.latitude],
        zoom: 15,
        attributionControl: false,
        dragRotate: false,
      });
    } catch {
      latest.current.onFail();
      return;
    }
    instance.on('error', (event) => {
      const status = (event.error as { status?: number } | undefined)?.status;
      if ((status === 401 || status === 403) && !instance.loaded()) latest.current.onFail();
    });
    instance.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    instance.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    instance.touchZoomRotate.disableRotation();

    const pin = document.createElement('img');
    pin.src = pinArt;
    pin.alt = '';
    pin.className = 'size-12 cursor-grab drop-shadow-[0_8px_10px_rgba(201,47,58,0.4)] active:cursor-grabbing';
    const point = new Marker({ element: pin, anchor: 'bottom', draggable: true }).setLngLat([start.longitude, start.latitude]).addTo(instance);
    point.on('dragend', () => {
      const { lng, lat } = point.getLngLat();
      latest.current.onChange({ latitude: lat, longitude: lng });
    });
    instance.on('click', (event) => {
      point.setLngLat(event.lngLat);
      latest.current.onChange({ latitude: event.lngLat.lat, longitude: event.lngLat.lng });
    });

    map.current = instance;
    marker.current = point;
    return () => {
      instance.remove();
      map.current = null;
      marker.current = null;
    };
  }, [apiKey]);

  // Follow changes made outside the map (search result, "use my location").
  useEffect(() => {
    const point = marker.current;
    if (!point || !map.current) return;
    const { lng, lat } = point.getLngLat();
    if (Math.abs(lng - value.longitude) < 1e-7 && Math.abs(lat - value.latitude) < 1e-7) return;
    point.setLngLat([value.longitude, value.latitude]);
    map.current.easeTo({ center: [value.longitude, value.latitude], zoom: Math.max(map.current.getZoom(), 15), duration: 600 });
  }, [value.latitude, value.longitude]);

  return <div ref={container} className="live-map size-full" />;
}
