import { LocateFixed, MapPin, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useState, type KeyboardEvent } from 'react';
import { MANUAL_PLACES } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { reversePlace, searchPlaces, type Place } from '../../../shared/map/geocoding';
import { liveMapKey } from '../../../shared/map/support';
import { Button } from '../../../shared/ui/Button';
import type { Point } from './LivePinMap';

const LivePinMap = lazy(() => import('./LivePinMap'));

interface PinPickerProps {
  value: Point;
  onChange: (point: Point) => void;
  /** Address parts found for a searched or dropped pin, for filling empty address fields. */
  onPlace?: (place: Place) => void;
}

/**
 * Where the shop is. With a MapTiler key: search an address, drag or click the pin, or use the
 * device location. Without one: pick an area or type coordinates. The pin is public (PRD 5.5).
 */
export function PinPicker({ value, onChange, onPlace }: PinPickerProps) {
  const key = liveMapKey();
  const [mapFailed, setMapFailed] = useState(false);
  const live = !!key && !mapFailed;

  return (
    <div className="flex flex-col gap-3">
      {key && <PlaceSearch apiKey={key} onPick={(place) => { onChange(place); onPlace?.(place); }} />}
      {live ? (
        <div className="relative h-72 overflow-hidden rounded-xl border border-line sm:h-80">
          <Suspense fallback={<div className="skeleton size-full" aria-hidden />}>
            <LivePinMap
              apiKey={key}
              value={value}
              onFail={() => setMapFailed(true)}
              onChange={(point) => {
                onChange(point);
                if (onPlace) void reversePlace(point.latitude, point.longitude, key).then((place) => place && onPlace(place), () => undefined);
              }}
            />
          </Suspense>
          <p className="glass-panel pointer-events-none absolute left-3 top-3 rounded-full px-3 py-1.5 text-caption font-semibold text-ink">
            Drag the pin or tap the map
          </p>
        </div>
      ) : (
        <ManualPin value={value} onChange={onChange} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tabular inline-flex items-center gap-1.5 text-caption text-ink-soft">
          <MapPin className="size-3.5 text-primary" aria-hidden />
          {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
        </p>
        <UseMyLocation onLocate={onChange} />
      </div>
      <p className="rounded-md bg-lavender-light px-3 py-2 text-caption text-ink">
        This pin is shown publicly on the map. Renters see your area and pin, not your street address.
      </p>
    </div>
  );
}

function PlaceSearch({ apiKey, onPick }: { apiKey: string; onPick: (place: Place) => void }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  // Search as the owner types, a moment after they stop.
  useEffect(() => {
    if (query.trim().length < 3 || query === picked) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setBusy(true);
      searchPlaces(query, apiKey, controller.signal)
        .then((places) => {
          setResults(places);
          setError(null);
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== 'AbortError') setError("Couldn't search places right now. Place the pin on the map instead.");
        })
        .finally(() => setBusy(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, apiKey, picked]);

  // Short queries show nothing; results from an earlier, longer query are simply not shown.
  const shown = query.trim().length >= 3 && query !== picked ? results : null;

  // Enter picks the first result and never submits the surrounding shop form.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (shown?.[0]) choose(shown[0]);
  };
  const choose = (place: Place) => {
    onPick(place);
    setPicked(place.label);
    setQuery(place.label);
    setResults(null);
  };

  return (
    <div role="search" className="relative">
      <label htmlFor={id} className="sr-only">
        Search for your shop's address
      </label>
      <div className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface pl-4 pr-1.5 focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgba(233,67,75,0.14)]">
        <Search className="size-4.5 shrink-0 text-ink-muted" aria-hidden />
        <input
          id={id}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search a street, barangay or town"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-body-lg outline-none placeholder:text-ink-muted"
        />
        {busy && <span className="mr-3 size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" aria-hidden />}
      </div>
      {error && <p className="mt-1.5 text-caption text-danger-ink">{error}</p>}
      {shown && (
        <ul role="listbox" aria-label="Places" className="absolute inset-x-0 top-14 z-20 overflow-hidden rounded-lg border border-line bg-surface shadow-floating animate-rise">
          {shown.length === 0 && <li className="px-4 py-3 text-body text-ink-soft">No places found. Try a nearby landmark or town.</li>}
          {shown.map((place) => (
            <li key={`${place.label}-${place.latitude}`} role="option" aria-selected={false}>
              <button type="button" onClick={() => choose(place)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-canvas">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span className="text-body text-ink">{place.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ManualPin({ value, onChange }: { value: Point; onChange: (point: Point) => void }) {
  const latId = useId();
  const lngId = useId();
  const field = 'h-12 w-full rounded-md border border-line bg-surface px-3 text-body-lg outline-none focus:border-primary';
  return (
    <div className="rounded-xl border border-dashed border-line bg-canvas p-4">
      <p className="text-body text-ink-soft">The live map isn't available here. Pick the closest area, then adjust the coordinates if you know them.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {MANUAL_PLACES.map((place) => (
          <button
            key={place.label}
            type="button"
            onClick={() => onChange({ latitude: place.lat, longitude: place.lng })}
            className={cx(
              'min-h-10 rounded-full border px-3 text-caption font-semibold',
              place.lat === value.latitude && place.lng === value.longitude ? 'border-primary/30 bg-primary-tint text-primary-dark' : 'border-line bg-surface text-ink-soft',
            )}
          >
            {place.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={latId} className="text-caption font-semibold text-ink">Latitude</label>
          <input id={latId} type="number" step="0.000001" min={-90} max={90} value={value.latitude} onChange={(e) => onChange({ ...value, latitude: Number(e.target.value) })} className={field} />
        </div>
        <div>
          <label htmlFor={lngId} className="text-caption font-semibold text-ink">Longitude</label>
          <input id={lngId} type="number" step="0.000001" min={-180} max={180} value={value.longitude} onChange={(e) => onChange({ ...value, longitude: Number(e.target.value) })} className={field} />
        </div>
      </div>
    </div>
  );
}

function UseMyLocation({ onLocate }: { onLocate: (point: Point) => void }) {
  const [state, setState] = useState<'idle' | 'locating' | 'failed'>('idle');
  const locate = () => {
    if (!('geolocation' in navigator)) return setState('failed');
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLocate({ latitude: Number(pos.coords.latitude.toFixed(6)), longitude: Number(pos.coords.longitude.toFixed(6)) });
        setState('idle');
      },
      () => setState('failed'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  return (
    <span className="flex items-center gap-2">
      {state === 'failed' && <span className="text-caption text-ink-soft">Couldn't get your location.</span>}
      <Button variant="ghost" size="sm" loading={state === 'locating'} icon={<LocateFixed className="size-4" aria-hidden />} onClick={locate}>
        I'm at the shop now
      </Button>
    </span>
  );
}
