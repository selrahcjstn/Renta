/**
 * MapTiler Geocoding (forward search and reverse lookup), limited to the Philippines.
 * https://docs.maptiler.com/cloud/api/geocoding/
 */

export interface Place {
  label: string;
  latitude: number;
  longitude: number;
  barangay: string | null;
  city: string | null;
  province: string | null;
}

interface Feature {
  place_name?: string;
  text?: string;
  center?: [number, number];
  place_type?: string[];
  context?: { id?: string; text?: string }[];
}

const KIND = (id: string | undefined) => id?.split('.')[0] ?? '';

const BARANGAY = ['neighbourhood', 'locality', 'subcity'];
// In priority order: a real municipality beats a generic "place" such as a subdivision.
const CITY = ['municipality', 'city', 'place'];
const PROVINCE = ['county', 'subregion', 'province'];

/** Turns a MapTiler feature into a place with whatever address parts it has. */
export function toPlace(feature: Feature): Place | null {
  if (!feature.center) return null;
  const parts: { kind: string; text: string }[] = [
    ...(feature.place_type ?? []).map((kind) => ({ kind, text: feature.text ?? '' })),
    ...(feature.context ?? []).map((c) => ({ kind: KIND(c.id), text: c.text ?? '' })),
  ].filter((p) => p.text);
  const find = (kinds: string[]) => {
    for (const kind of kinds) {
      const part = parts.find((p) => p.kind === kind);
      if (part) return part.text;
    }
    return null;
  };
  return {
    label: feature.place_name ?? feature.text ?? '',
    longitude: feature.center[0],
    latitude: feature.center[1],
    barangay: find(BARANGAY),
    city: find(CITY),
    province: find(PROVINCE),
  };
}

async function request(path: string, key: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://api.maptiler.com/geocoding/${path}.json?key=${encodeURIComponent(key)}&country=ph&language=en&limit=5`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const body = (await res.json()) as { features?: Feature[] };
  return (body.features ?? []).map(toPlace).filter((p): p is Place => p !== null);
}

export const searchPlaces = (query: string, key: string, signal?: AbortSignal) =>
  request(encodeURIComponent(query.trim()), key, signal);

export const reversePlace = async (latitude: number, longitude: number, key: string) =>
  (await request(`${longitude.toFixed(6)},${latitude.toFixed(6)}`, key))[0] ?? null;

/**
 * A short name for a picked place, such as "San Vicente, Malolos" or "Malolos, Bulacan", for the
 * location button. Falls back to the first two parts of the full name, without the country.
 */
export function shortPlaceLabel(place: Place): string {
  if (place.city) {
    const parts = place.barangay ? [place.barangay, place.city] : [place.city, place.province];
    return [...new Set(parts.filter((p): p is string => !!p))].join(', ');
  }
  // Every result is in the Philippines, so the country adds nothing.
  const parts = place.label.split(',').map((p) => p.trim()).filter((p) => p && p !== 'Philippines');
  return parts.slice(0, 2).join(', ') || place.label;
}
