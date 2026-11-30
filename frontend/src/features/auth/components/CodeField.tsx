import { useEffect, useState } from 'react';
import { TextField } from '../../../shared/ui/TextField';

/** The box for an emailed 6-digit code. Keeps digits only, so a pasted "482 913" works. */
export function CodeField({ value, onChange, error }: { value: string; onChange: (code: string) => void; error?: string }) {
  return (
    <TextField
      label="6-digit code"
      inputMode="numeric"
      autoComplete="one-time-code"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      error={error}
      className="[&_input]:text-h2 [&_input]:tracking-[0.4em]"
    />
  );
}

/** The server sends at most one code email a minute per account. */
export const RESEND_SECONDS = 60;

/** Seconds left before "send a new code" works again, and a way to start the wait over. */
export function useResendWait(): [number, () => void] {
  const [wait, setWait] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  return [wait, () => setWait(RESEND_SECONDS)];
}

/** "Didn't get it? … send a new code", disabled during the wait. */
export function ResendCode({ wait, onResend }: { wait: number; onResend: () => void }) {
  return (
    <p className="mt-6 text-center text-body text-ink-soft">
      Didn&apos;t get it? Check your spam folder, or{' '}
      <button type="button" onClick={onResend} disabled={wait > 0} className="font-semibold text-primary-dark hover:underline disabled:text-ink-muted disabled:no-underline">
        {wait > 0 ? `send a new code in ${wait}s` : 'send a new code'}
      </button>
    </p>
  );
}
