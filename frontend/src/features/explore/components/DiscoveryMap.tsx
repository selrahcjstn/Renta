import { lazy, Suspense, useState } from 'react';
import { cx } from '../../../shared/lib/cx';
import { liveMapKey } from '../../../shared/map/support';
import { IllustratedMap } from './IllustratedMap';
import type { MapProps } from './map-props';

const LiveMap = lazy(() => import('./LiveMap'));

/**
 * The map used across the app. The live MapTiler map when a key is configured and the browser can
 * draw it; otherwise, or if the key is rejected, the built-in illustrated map. Same props either way.
 */
export function DiscoveryMap(props: MapProps) {
  const [failed, setFailed] = useState(false);
  const key = liveMapKey();

  if (!key || failed) return <IllustratedMap {...props} />;

  return (
    <Suspense fallback={<div aria-hidden className={cx('skeleton relative', props.className)} />}>
      <LiveMap {...props} apiKey={key} onFail={() => setFailed(true)} />
    </Suspense>
  );
}
