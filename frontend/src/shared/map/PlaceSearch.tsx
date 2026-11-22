import { MapPin, Search } from 'lucide-react';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import { searchPlaces, type Place } from './geocoding';

interface PlaceSearchProps {
  apiKey: string;
  /** Read by screen readers; the placeholder shows an example. */
  label: string;
  placeholder: string;
  /** Shown when the place search service fails, with what to do instead. */
  failMessage: string;
  onPick: (place: Place) => void;
  /** Results float over the content below (forms) or push it down (sheets). */
  floating?: boolean;
  /** Keeps the picked place's name in the box (forms) or clears it (pickers that close). */
  keepPicked?: boolean;
}

/**
 * MapTiler place search as the user types (PRD LOC-07). It is not a form, so pressing Enter picks
 * the first result and never submits a surrounding form.
 */
export function PlaceSearch({ apiKey, label, placeholder, failMessage, onPick, floating = true, keepPicked = true }: PlaceSearchProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  // Search a moment after typing stops.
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
          if ((e as Error).name !== 'AbortError') setError(failMessage);
        })
        .finally(() => setBusy(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, apiKey, picked, failMessage]);

  // Short queries show nothing; results from an earlier, longer query are simply not shown.
  const shown = query.trim().length >= 3 && query !== picked ? results : null;

  const choose = (place: Place) => {
    onPick(place);
    setResults(null);
    if (keepPicked) {
      setPicked(place.label);
      setQuery(place.label);
    } else {
      setQuery('');
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (shown?.[0]) choose(shown[0]);
  };

  return (
    <div role="search" className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface pl-4 pr-1.5 focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgba(233,67,75,0.14)]">
        <Search className="size-4.5 shrink-0 text-ink-muted" aria-hidden />
        <input
          id={id}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-body-lg outline-none placeholder:text-ink-muted"
        />
        {busy && <span className="mr-3 size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" aria-hidden />}
      </div>
      {error && <p className="mt-1.5 text-caption text-danger-ink">{error}</p>}
      {shown && (
        <ul
          role="listbox"
          aria-label="Places"
          className={cx(
            'overflow-hidden rounded-lg border border-line bg-surface animate-rise',
            floating ? 'absolute inset-x-0 top-14 z-20 shadow-floating' : 'mt-2',
          )}
        >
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
