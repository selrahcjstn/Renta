import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { LatLng } from '../lib/geo';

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

type GpsState = 'idle' | 'locating' | 'denied' | 'unavailable';

interface LocationContextValue {
  location: SelectedLocation;
  gps: GpsState;
  choose: (place: SelectedLocation) => void;
  /** Asks for the browser location only now, when the user taps it (PRD LOC-01). */
  locateMe: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

/**
 * The renter's selected location stays in this browser tab. Search receives it rounded to about
 * 10 m, only to compute approximate distances; it is never stored or shown to shop owners (PRD LOC-08).
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<SelectedLocation>(MANUAL_PLACES[0]!);
  const [gps, setGps] = useState<GpsState>('idle');

  const locateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGps('unavailable');
      return;
    }
    setGps('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          label: 'Near you',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: 'gps',
        });
        setGps('idle');
      },
      (error) => setGps(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, []);

  const value = useMemo(
    () => ({ location, gps, choose: setLocation, locateMe }),
    [location, gps, locateMe],
  );
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const value = useContext(LocationContext);
  if (!value) throw new Error('useLocationContext must be used inside LocationProvider');
  return value;
}
