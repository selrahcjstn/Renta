import { lazy, Suspense, useState } from 'react';
import { config } from '../../../shared/config';
import { cx } from '../../../shared/lib/cx';
import { IllustratedMap } from './IllustratedMap';
import type { MapProps } from './map-props';

const LiveMap = lazy(() => import('./LiveMap'));

let webGlSupport: boolean | undefined;

function supportsWebGl(): boolean {
  if (webGlSupport === undefined) {
    try {
      const canvas = document.createElement('canvas');
      webGlSupport = !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
    } catch {
      webGlSupport = false;
    }
  }
  return webGlSupport;
}

/**
 * The map used across the app. The live MapTiler map when a key is configured and the browser can
 * draw it; otherwise, or if the key is rejected, the built-in illustrated map. Same props either way.
 */
export function DiscoveryMap(props: MapProps) {
  const [failed, setFailed] = useState(false);
  const key = config.mapTilerKey;

  if (!key || failed || !supportsWebGl()) return <IllustratedMap {...props} />;

  return (
    <Suspense fallback={<div aria-hidden className={cx('skeleton relative', props.className)} />}>
      <LiveMap {...props} apiKey={key} onFail={() => setFailed(true)} />
    </Suspense>
  );
}
