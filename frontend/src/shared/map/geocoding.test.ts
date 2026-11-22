import { searchPlaces, shortPlaceLabel, toPlace } from './geocoding';

const malolos = {
  place_name: 'San Vicente, Malolos, Bulacan, Philippines',
  text: 'San Vicente',
  center: [120.8114, 14.8433] as [number, number],
  place_type: ['neighbourhood'],
  context: [
    { id: 'municipality.1', text: 'Malolos' },
    { id: 'county.2', text: 'Bulacan' },
    { id: 'region.3', text: 'Central Luzon' },
    { id: 'country.4', text: 'Philippines' },
  ],
};

describe('toPlace', () => {
  it('reads the coordinates and the barangay, city and province', () => {
    expect(toPlace(malolos)).toEqual({
      label: 'San Vicente, Malolos, Bulacan, Philippines',
      latitude: 14.8433,
      longitude: 120.8114,
      barangay: 'San Vicente',
      city: 'Malolos',
      province: 'Bulacan',
    });
  });

  it('copes with a feature that only knows the city', () => {
    expect(toPlace({ text: 'Plaridel', center: [120.85, 14.88], place_type: ['municipality'] })).toMatchObject({
      city: 'Plaridel',
      barangay: null,
      province: null,
    });
  });

  it('prefers the municipality over a subdivision called a "place"', () => {
    const subdivision = {
      place_name: 'Guiguinto Homes, Guiguinto, Philippines',
      text: 'Guiguinto Homes',
      center: [120.87, 14.83] as [number, number],
      place_type: ['place'],
      context: [{ id: 'municipality.9', text: 'Guiguinto' }, { id: 'county.2', text: 'Bulacan' }],
    };
    expect(toPlace(subdivision)).toMatchObject({ city: 'Guiguinto', province: 'Bulacan' });
  });

  it('skips features without coordinates', () => {
    expect(toPlace({ text: 'Somewhere' })).toBeNull();
  });
});

describe('searchPlaces', () => {
  afterEach(() => vi.restoreAllMocks());

  it('searches within the Philippines and returns places', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ features: [malolos] })));
    const places = await searchPlaces('san vicente malolos', 'KEY');
    expect(places[0]?.city).toBe('Malolos');
    const url = fetchSpy.mock.calls[0]?.[0] as string;
    expect(url).toContain('/geocoding/san%20vicente%20malolos.json');
    expect(url).toContain('country=ph');
  });

  it('fails loudly when MapTiler refuses the request', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 403 }));
    await expect(searchPlaces('x', 'KEY')).rejects.toThrow('403');
  });
});

describe('shortPlaceLabel', () => {
  const place = { label: 'San Vicente, Malolos, Bulacan, Philippines', latitude: 0, longitude: 0, barangay: 'San Vicente', city: 'Malolos', province: 'Bulacan' };

  it('names the barangay and city, or the city and province', () => {
    expect(shortPlaceLabel(place)).toBe('San Vicente, Malolos');
    expect(shortPlaceLabel({ ...place, barangay: null })).toBe('Malolos, Bulacan');
    expect(shortPlaceLabel({ ...place, barangay: null, province: null })).toBe('Malolos');
  });

  it('falls back to the start of the full name', () => {
    expect(shortPlaceLabel({ ...place, barangay: null, city: null, label: 'SM City Marilao, Marilao, Bulacan' })).toBe('SM City Marilao, Marilao');
    expect(shortPlaceLabel({ ...place, barangay: null, city: null, label: 'Marilao River, Philippines' })).toBe('Marilao River');
  });
});
