import { Check, ChevronDown, History, LocateFixed, MapPin } from 'lucide-react';
import { useState } from 'react';
import { config } from '../../../shared/config';
import { MANUAL_PLACES, useLocationContext, type SelectedLocation } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { shortPlaceLabel } from '../../../shared/map/geocoding';
import { PlaceSearch } from '../../../shared/map/PlaceSearch';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';

const GPS_MESSAGE = {
  idle: null,
  locating: 'Finding your location…',
  denied: 'Location is off. Search for a place or pick one below.',
  unavailable: "We couldn't get your location. Search for a place or pick one below.",
};

/**
 * Shows the selected location with a change action. GPS is optional and asked for only on tap;
 * searching a town or barangay, or picking an area, always works (PRD LOC-01, LOC-02, LOC-07).
 */
export function LocationPicker({ className }: { className?: string }) {
  const { location, recent, gps, choose, locateMe } = useLocationContext();
  const [open, setOpen] = useState(false);
  const pick = (place: SelectedLocation) => {
    choose(place);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx(
          'inline-flex min-h-11 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full text-label font-semibold text-ink hover:text-primary-dark',
          className,
        )}
      >
        <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="sr-only">Location: </span>
        <span className="truncate">{location.label}</span>
        <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
      </button>

      <Sheet open={open} title="Choose a location" onClose={() => setOpen(false)}>
        <p className="text-body text-ink-soft">
          See rentals around you or anywhere you're headed. Shop owners never see your location.
        </p>
        {config.mapTilerKey && (
          <div className="mt-4">
            <PlaceSearch
              apiKey={config.mapTilerKey}
              label="Search for a town, city or barangay"
              placeholder="Search a town, city or barangay"
              failMessage="Couldn't search places right now. Pick an area below."
              floating={false}
              keepPicked={false}
              onPick={(place) => pick({ label: shortPlaceLabel(place), lat: place.latitude, lng: place.longitude, source: 'manual' })}
            />
          </div>
        )}
        <Button
          variant="secondary"
          block
          className="mt-3"
          loading={gps === 'locating'}
          icon={<LocateFixed className="size-5 text-primary" aria-hidden />}
          onClick={locateMe}
        >
          Use my current location
        </Button>
        {GPS_MESSAGE[gps] && (
          <p role="status" className="mt-2 text-caption text-ink-soft">
            {GPS_MESSAGE[gps]}
          </p>
        )}
        {recent.length > 0 && <PlaceList title="Recent" places={recent} current={location} onPick={pick} recent />}
        <PlaceList title={config.mapTilerKey ? 'Popular areas' : 'Or pick an area'} places={MANUAL_PLACES} current={location} onPick={pick} />
      </Sheet>
    </>
  );
}

interface PlaceListProps {
  title: string;
  places: SelectedLocation[];
  current: SelectedLocation;
  onPick: (place: SelectedLocation) => void;
  recent?: boolean;
}

function PlaceList({ title, places, current, onPick, recent = false }: PlaceListProps) {
  const Icon = recent ? History : MapPin;
  return (
    <section>
      <h3 className="mb-2 mt-6 text-label font-semibold text-ink-soft">{title}</h3>
      <ul className="flex flex-col gap-1">
        {places.map((place) => {
          const selected = current.source === 'manual' && place.label === current.label && place.lat === current.lat && place.lng === current.lng;
          return (
            <li key={`${place.label}-${place.lat}-${place.lng}`}>
              <button
                type="button"
                onClick={() => onPick(place)}
                aria-current={selected || undefined}
                className={cx(
                  'flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-body-lg',
                  selected ? 'bg-primary-tint font-semibold text-primary-dark' : 'hover:bg-canvas',
                )}
              >
                <Icon className="size-4 shrink-0 opacity-70" aria-hidden />
                <span className="flex-1">{place.label}</span>
                {selected && <Check className="size-4" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
