import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { config } from '../config';
import type { LatLng } from '../lib/geo';
import { reversePlace, shortPlaceLabel } from '../map/geocoding';

export interface SelectedLocation extends LatLng {
  label: string;
  source: 'manual' | 'gps';
}

/** Places a renter can pick by hand when they skip or deny GPS (PRD LOC-02). */
export const MANUAL_PLACES: SelectedLocation[] = [
  { label: 'Malolos, Bulacan', lat: 14.8433, lng: 120.8114, source: 'manual' },
  { label: 'Guiguinto, Bulacan', lat: 14.8333, lng: 120.8786, source: 'manual' },
  { label: 'Plaridel, Bulacan', lat: 14.8868, lng: 120.8576, source: 'manual' },
  { label: 'Calumpit, Bulacan', lat: 14.9163, lng: 120.7659, source: 'manual' },
  { label: 'Quezon City, Metro Manila', lat: 14.676, lng: 121.0437, source: 'manual' },
];

const STORAGE_KEY = 'renta.location';
const MAX_RECENT = 3;

type GpsState = 'idle' | 'locating' | 'denied' | 'unavailable';

interface LocationContextValue {
  location: SelectedLocation;
  /** Places the renter searched for before, newest first, on this device only. */
  recent: SelectedLocation[];
  gps: GpsState;
  choose: (place: SelectedLocation) => void;
  /** Asks for the browser location only now, when the user taps it (PRD LOC-01). */
  locateMe: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

const isPlace = (value: unknown): value is SelectedLocation => {
  const v = value as SelectedLocation | null;
  return !!v && typeof v.label === 'string' && Number.isFinite(v.lat) && Number.isFinite(v.lng) && v.source === 'manual';
};

/** What this browser remembers: picked places only, never a GPS position. */
function load(): { selected: SelectedLocation; recent: SelectedLocation[] } {
  const fallback = { selected: MANUAL_PLACES[0]!, recent: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as { selected?: unknown; recent?: unknown } | null;
    if (!saved) return fallback;
    return {
      selected: isPlace(saved.selected) ? saved.selected : fallback.selected,
      recent: Array.isArray(saved.recent) ? saved.recent.filter(isPlace).slice(0, MAX_RECENT) : [],
    };
  } catch {
    return fallback;
  }
}

function save(selected: SelectedLocation, recent: SelectedLocation[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ selected, recent }));
  } catch {
    // Storage blocked (private window, site data off): the choice simply lasts for this visit.
  }
}

const samePlace = (a: LatLng, b: LatLng) => Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lng - b.lng) < 1e-4;
/** About 100 m: enough to name the area, without handing the map provider an exact position. */
const coarse = (n: number) => Math.round(n * 1000) / 1000;

/**
 * The renter's selected location. A picked place is remembered on this device; a GPS position is
 * not. Search receives the location rounded to about 10 m, only to compute approximate
 * distances; it is never stored or shown to shop owners (PRD LOC-08).
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load);
  const [location, setLocation] = useState<SelectedLocation>(initial.selected);
  const [recent, setRecent] = useState<SelectedLocation[]>(initial.recent);
  const [gps, setGps] = useState<GpsState>('idle');
  // The current choice, so a slow GPS area lookup never overwrites a place picked meanwhile.
  const latest = useRef(location);
  useEffect(() => {
    latest.current = location;
  }, [location]);

  const choose = useCallback((place: SelectedLocation) => {
    setLocation(place);
    if (place.source !== 'manual') return;
    setRecent((current) => {
      const listed = MANUAL_PLACES.some((p) => samePlace(p, place));
      const next = listed ? current : [place, ...current.filter((p) => !samePlace(p, place))].slice(0, MAX_RECENT);
      save(place, next);
      return next;
    });
  }, []);

  const locateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGps('unavailable');
      return;
    }
    setGps('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here: SelectedLocation = { label: 'Near you', lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'gps' };
        setLocation(here);
        setGps('idle');
        // Name the area ("Near San Vicente, Malolos") when place search is available.
        if (!config.mapTilerKey) return;
        reversePlace(coarse(here.lat), coarse(here.lng), config.mapTilerKey).then(
          (place) => {
            if (place && latest.current === here) setLocation({ ...here, label: `Near ${shortPlaceLabel(place)}` });
          },
          () => undefined,
        );
      },
      (error) => setGps(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, []);

  const value = useMemo(() => ({ location, recent, gps, choose, locateMe }), [location, recent, gps, choose, locateMe]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const value = useContext(LocationContext);
  if (!value) throw new Error('useLocationContext must be used inside LocationProvider');
  return value;
}
