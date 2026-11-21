import { PipAvatar } from '../brand/PipMascot';

/** Shown while a page's code is downloading (routes are lazy-loaded, see app/router.tsx). */
export function PageLoader() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <span className="clay-panel grid size-16 place-items-center rounded-xl">
          <PipAvatar pose="default" className="w-12 animate-float" />
        </span>
        <span className="text-caption font-medium text-ink-soft">Loading…</span>
      </div>
    </div>
  );
}
