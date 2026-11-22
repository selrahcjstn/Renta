import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationPicker } from '../../features/catalog/components/LocationPicker';
import { config } from '../config';
import { LocationProvider, useLocationContext } from './LocationProvider';

const STORAGE_KEY = 'renta.location';

const feature = (name: string, lng: number, lat: number) => ({
  place_name: `${name}, Marilao, Bulacan, Philippines`,
  text: name,
  center: [lng, lat],
  place_type: ['neighbourhood'],
  context: [
    { id: 'municipality.1', text: 'Marilao' },
    { id: 'county.2', text: 'Bulacan' },
  ],
});

function Shown() {
  const { location } = useLocationContext();
  return <p data-testid="where">{`${location.label} ${location.lat},${location.lng} ${location.source}`}</p>;
}

const renderPicker = () =>
  render(
    <LocationProvider>
      <LocationPicker />
      <Shown />
    </LocationProvider>,
  );

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  config.mapTilerKey = 'KEY';
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((async () =>
    new Response(JSON.stringify({ features: [feature('Lambakin', 120.95, 14.7581)] }), { status: 200 })) as typeof fetch);
});
afterEach(() => {
  config.mapTilerKey = null;
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'geolocation');
});

describe('location picker', () => {
  it('finds a barangay by name, selects it with a short label and remembers it', async () => {
    const view = renderPicker();
    await userEvent.click(screen.getByRole('button', { name: /location:s*malolos, bulacan/i }));
    await userEvent.type(screen.getByLabelText(/search for a town, city or barangay/i), 'lambakin');
    await userEvent.click(await screen.findByRole('button', { name: /lambakin, marilao, bulacan/i }));

    expect(screen.getByTestId('where')).toHaveTextContent('Lambakin, Marilao 14.7581,120.95 manual');
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('/geocoding/lambakin.json');

    // A new visit starts from the remembered place, with it under "Recent".
    view.unmount();
    renderPicker();
    expect(screen.getByTestId('where')).toHaveTextContent('Lambakin, Marilao');
    await userEvent.click(screen.getByRole('button', { name: /location:s*lambakin, marilao/i }));
    expect(screen.getByRole('heading', { name: 'Recent' })).toBeInTheDocument();
  });

  it('names the GPS area from a rounded position and never stores the position', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: PositionCallback) => ok({ coords: { latitude: 14.843312, longitude: 120.811456 } } as GeolocationPosition),
      },
    });
    fetchSpy.mockImplementation((async () =>
      new Response(JSON.stringify({ features: [{ ...feature('San Vicente', 120.811, 14.843), context: [{ id: 'municipality.1', text: 'Malolos' }] }] }), { status: 200 })) as typeof fetch);

    renderPicker();
    await userEvent.click(screen.getByRole('button', { name: /location:/i }));
    await userEvent.click(screen.getByRole('button', { name: /use my current location/i }));

    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('Near San Vicente, Malolos 14.843312,120.811456 gps'));
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('/geocoding/120.811000,14.843000.json');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('ignores a damaged saved value and still works without place search', async () => {
    localStorage.setItem(STORAGE_KEY, '{"selected":{"label":"x","lat":"nope"}');
    config.mapTilerKey = null;
    renderPicker();
    expect(screen.getByTestId('where')).toHaveTextContent('Malolos, Bulacan');
    await userEvent.click(screen.getByRole('button', { name: /location:/i }));
    expect(screen.queryByLabelText(/search for a town/i)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Plaridel, Bulacan' }));
    expect(screen.getByTestId('where')).toHaveTextContent('Plaridel, Bulacan');
  });
});
