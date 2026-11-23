import { MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { requestPasswordReset } from '../api/auth-api';
import { AuthLayout } from '../components/AuthLayout';
import { FormAlert } from '../components/FormAlert';
import { validateEmail } from '../validation';

/** Step one of a password reset (PRD AUTH-03): ask for a link by email. */
export function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(() => (location.state as { email?: string } | null)?.email ?? '');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateEmail(email);
    setError(found);
    if (found) return;
    setFormError(null);
    setBusy(true);
    try {
      await requestPasswordReset(email.trim());
      setSentTo(email.trim());
    } catch (e) {
      setFormError(parseApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" subtitle="Look for an email from Renta with a link to choose a new password." pose="default">
        <div className="clay-panel flex items-start gap-3 rounded-xl p-4" role="status">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-success-ink" aria-hidden />
          <p className="text-body text-ink">
            If <span className="break-all font-semibold">{sentTo}</span> has a Renta account, the email is on its way. The link works once, for 30 minutes. Not there after a few minutes? Check your spam folder.
          </p>
        </div>
        <ButtonLink to={paths.signIn} block className="mt-6 rounded-full">
          Back to sign in
        </ButtonLink>
        <p className="mt-4 text-center text-body text-ink-soft">
          Wrong email?{' '}
          <button type="button" onClick={() => setSentTo(null)} className="font-semibold text-primary-dark hover:underline">
            Try another
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter the email you signed up with and we'll send you a link to choose a new one." pose="default">
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField label="Email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Sending' : 'Send reset link'}
        </Button>
      </form>
      <p className="mt-6 text-center text-body text-ink-soft">
        Remembered it?{' '}
        <Link to={paths.signIn} className="font-semibold text-primary-dark hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
