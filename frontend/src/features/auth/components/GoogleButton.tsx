import { useEffect, useRef, useState } from 'react';
import googleG from '../../../assets/brand/google-g.svg';
import { config } from '../../../shared/config';
import { cx } from '../../../shared/lib/cx';
import { useAuthConfig } from '../api/auth-api';

interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential?: string }) => void; ux_mode?: 'popup'; auto_select?: boolean; cancel_on_tap_outside?: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';
let gisLoading: Promise<GoogleId> | null = null;

/** Loads Google Identity Services once per page. */
function loadGis(): Promise<GoogleId> {
  gisLoading ??= new Promise<GoogleId>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google script loaded without the API')));
    script.onerror = () => {
      gisLoading = null;
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.appendChild(script);
  });
  return gisLoading;
}

interface GoogleButtonProps {
  /** Called with Google's ID token after the user picks an account. */
  onCredential: (credential: string) => void;
  mode: 'signin' | 'signup';
  disabled?: boolean;
}

/**
 * "Continue with Google". With a client ID configured here and on the server, renders Google's own
 * button (required by Google's branding rules) inside our frame. Otherwise shows the same design as
 * an unavailable control with a short reason, so the layout never jumps.
 */
export function GoogleButton({ onCredential, mode, disabled }: GoogleButtonProps) {
  const server = useAuthConfig();
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const clientId = config.googleClientId;
  const enabled = !!clientId && server.data?.google === true;

  useEffect(() => {
    callback.current = onCredential;
  });

  useEffect(() => {
    if (!enabled || !clientId) return;
    let alive = true;
    loadGis().then(
      (gis) => {
        const element = holder.current;
        if (!alive || !element) return;
        gis.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
          callback: ({ credential }) => credential && callback.current(credential),
        });
        gis.renderButton(element, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'signup' ? 'signup_with' : 'continue_with',
          logo_alignment: 'center',
          width: Math.min(400, Math.max(240, Math.round(element.getBoundingClientRect().width))),
        });
        setReady(true);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [enabled, clientId, mode]);

  const unavailable = !enabled || failed;
  const reason = failed
    ? "Google sign-in couldn't load. Check your connection or use email."
    : server.isPending
      ? null
      : 'Google sign-in is not set up yet. Use email for now.';

  return (
    <div>
      <div className={cx('relative h-12', disabled && 'pointer-events-none opacity-60')}>
        {/* Our design, shown while Google's button loads and whenever it is unavailable. */}
        {(!ready || unavailable) && (
          <button
            type="button"
            disabled
            aria-describedby={unavailable && reason ? 'google-reason' : undefined}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-white text-body-lg font-semibold text-ink shadow-[0_1px_2px_rgba(39,36,43,0.06)] disabled:cursor-not-allowed"
          >
            <img src={googleG} alt="" className={cx('size-5', unavailable && !server.isPending && 'grayscale')} />
            <span className={cx(unavailable && !server.isPending && 'text-ink-muted')}>
              {mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
            </span>
          </button>
        )}
        {enabled && !failed && (
          <div ref={holder} className={cx('absolute inset-0 flex justify-center [&_iframe]:!mx-auto', !ready && 'opacity-0')} />
        )}
      </div>
      {unavailable && reason && (
        <p id="google-reason" className="mt-2 text-center text-caption text-ink-muted">
          {reason}
        </p>
      )}
    </div>
  );
}
