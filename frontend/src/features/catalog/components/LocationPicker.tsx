import { Check, ChevronDown, LocateFixed, MapPin } from 'lucide-react';
import { useState } from 'react';
import { MANUAL_PLACES, useLocationContext } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';

const GPS_MESSAGE = {
  idle: null,
  locating: 'Finding your location…',
  denied: 'Location is off. Choose a location manually below.',
  unavailable: "We couldn't get your location. Choose one manually below.",
};

/**
 * Shows the selected location with a change action. GPS is optional and asked for only on tap;
 * manual choice always works (PRD LOC-01, LOC-02).
 */
export function LocationPicker({ className }: { className?: string }) {
  const { location, gps, choose, locateMe } = useLocationContext();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx(
          'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full text-label font-semibold text-ink hover:text-primary-dark',
          className,
        )}
      >
        <MapPin className="size-4 text-primary" aria-hidden />
        <span className="sr-only">Location: </span>
        {location.label}
        <ChevronDown className="size-4 text-ink-muted" aria-hidden />
      </button>

      <Sheet open={open} title="Choose a location" onClose={() => setOpen(false)}>
        <p className="text-body text-ink-soft">
          Turn on location to discover rental shops nearby. Your exact position stays on this device
          and is never shared with shop owners.
        </p>
        <Button
          variant="secondary"
          block
          className="mt-4"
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
        <h3 className="mb-2 mt-6 text-label font-semibold text-ink-soft">Or pick an area</h3>
        <ul className="flex flex-col gap-1">
          {MANUAL_PLACES.map((place) => {
            const selected = place.label === location.label;
            return (
              <li key={place.label}>
                <button
                  type="button"
                  onClick={() => {
                    choose(place);
                    setOpen(false);
                  }}
                  aria-current={selected || undefined}
                  className={cx(
                    'flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-body-lg',
                    selected ? 'bg-primary-tint font-semibold text-primary-dark' : 'hover:bg-canvas',
                  )}
                >
                  <MapPin className="size-4 shrink-0 opacity-70" aria-hidden />
                  <span className="flex-1">{place.label}</span>
                  {selected && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}
