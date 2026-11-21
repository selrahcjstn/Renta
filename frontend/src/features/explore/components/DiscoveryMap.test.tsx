import { render, screen } from '@testing-library/react';
import { SHOPS } from '../../../mocks/sample-data';

const settings = vi.hoisted(() => ({ mapTilerKey: null as string | null }));

vi.mock('../../../shared/config', () => ({
  config: {
    apiUrl: 'http://localhost:3000/api',
    get mapTilerKey() {
      return settings.mapTilerKey;
    },
  },
}));

// jsdom cannot draw WebGL, so the live map is replaced by a marker the test can find.
vi.mock('./LiveMap', () => ({
  default: ({ onFail }: { onFail: () => void }) => (
    <button type="button" onClick={onFail}>
      live map
    </button>
  ),
}));

const renderMap = async () => {
  // Fresh modules each time: DiscoveryMap caches the WebGL check at module level.
  vi.resetModules();
  const { DiscoveryMap } = await import('./DiscoveryMap');
  const { LocationProvider } = await import('../../../shared/location/LocationProvider');
  return render(
    <LocationProvider>
      <DiscoveryMap shops={SHOPS} selectedId={null} onSelect={() => undefined} />
    </LocationProvider>,
  );
};

const stubWebGl = (available: boolean) =>
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue((available ? {} : null) as never);

afterEach(() => {
  vi.restoreAllMocks();
  settings.mapTilerKey = null;
});

describe('DiscoveryMap', () => {
  it('uses the illustrated map when no MapTiler key is set', async () => {
    stubWebGl(true);
    await renderMap();
    expect(screen.getByText(/illustrative map/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /techrental hub/i })).toBeInTheDocument();
  });

  it('uses the illustrated map when the browser has no WebGL', async () => {
    settings.mapTilerKey = 'test-key';
    stubWebGl(false);
    await renderMap();
    expect(screen.getByText(/illustrative map/i)).toBeInTheDocument();
  });

  it('uses the live map with a key and WebGL, and falls back if it fails to load', async () => {
    settings.mapTilerKey = 'test-key';
    stubWebGl(true);
    await renderMap();
    const live = await screen.findByRole('button', { name: 'live map' });
    live.click();
    expect(await screen.findByText(/illustrative map/i)).toBeInTheDocument();
  });
});
