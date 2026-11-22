import { LocateFixed, MapPin } from 'lucide-react';
import { lazy, Suspense, useId, useState } from 'react';
import { MANUAL_PLACES } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { reversePlace, type Place } from '../../../shared/map/geocoding';
import { PlaceSearch } from '../../../shared/map/PlaceSearch';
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
      {key && (
        <PlaceSearch
          apiKey={key}
          label="Search for your shop's address"
          placeholder="Search a street, barangay or town"
          failMessage="Couldn't search places right now. Place the pin on the map instead."
          onPick={(place) => {
            onChange(place);
            onPlace?.(place);
          }}
        />
      )}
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
