import { MailCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { Button } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { requestPasswordReset, resetPasswordWithCode } from '../api/auth-api';
import { AuthLayout } from '../components/AuthLayout';
import { FormAlert } from '../components/FormAlert';
import { NewPasswordFields, type NewPassword } from '../components/NewPasswordFields';
import type { SignInNotice } from '../routes/redirect';
import { validateEmail, validateNewPassword, validateResetCode, type FieldErrors } from '../validation';

/** The server sends at most one email a minute per account. */
const RESEND_SECONDS = 60;

/**
 * A password reset (PRD AUTH-03): ask for an email, then type its 6-digit code here with a new
 * password. The button in the same email opens the reset page instead.
 */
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

  if (sentTo) return <EnterCode email={sentTo} onChangeEmail={() => setSentTo(null)} />;

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter the email you signed up with and we'll send you a code to choose a new one." pose="default">
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField label="Email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Sending' : 'Send code'}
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

function EnterCode({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [form, setForm] = useState<NewPassword>({ password: '', confirm: '' });
  const [errors, setErrors] = useState<FieldErrors<'code' | keyof NewPassword>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found: FieldErrors<'code' | keyof NewPassword> = { code: validateResetCode(code), ...validateNewPassword(form) };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setFormError(null);
    setBusy(true);
    try {
      await resetPasswordWithCode(email, code, form.password);
      const state: SignInNotice = { notice: 'Your password was changed. Sign in with the new one.' };
      await navigate(paths.signIn, { replace: true, state });
    } catch (e) {
      setFormError(parseApiError(e).message);
      setBusy(false);
    }
  }

  async function resend() {
    if (wait > 0) return;
    setFormError(null);
    try {
      await requestPasswordReset(email);
      setWait(RESEND_SECONDS);
      setResent(true);
      setCode('');
    } catch (e) {
      setFormError(parseApiError(e).message);
    }
  }

  const set = (key: keyof NewPassword, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  return (
    <AuthLayout title="Enter the code" subtitle="Type the 6-digit code from the email, then choose a new password." pose="default">
      <div className="clay-panel mb-5 flex items-start gap-3 rounded-xl p-4" role="status">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-success-ink" aria-hidden />
        <p className="text-body text-ink">
          {resent ? 'We sent a new code. Only the newest one works. ' : ''}
          If <span className="break-all font-semibold">{email}</span> has a Renta account, the code is on its way. It works once, for 30 minutes. You can also use the button in the email.
        </p>
      </div>
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField
          label="6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => {
            // Pasted codes may carry spaces or a dash.
            setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
            if (errors.code) setErrors((x) => ({ ...x, code: undefined }));
          }}
          error={errors.code}
          className="[&_input]:text-h2 [&_input]:tracking-[0.4em]"
        />
        <NewPasswordFields value={form} errors={errors} onChange={set} />
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Saving' : 'Save new password'}
        </Button>
      </form>
      <p className="mt-6 text-center text-body text-ink-soft">
        Didn&apos;t get it? Check your spam folder, or{' '}
        <button type="button" onClick={() => void resend()} disabled={wait > 0} className="font-semibold text-primary-dark hover:underline disabled:text-ink-muted disabled:no-underline">
          {wait > 0 ? `send a new code in ${wait}s` : 'send a new code'}
        </button>
      </p>
      <p className="mt-2 text-center text-body text-ink-soft">
        Wrong email?{' '}
        <button type="button" onClick={onChangeEmail} className="font-semibold text-primary-dark hover:underline">
          Try another
        </button>
      </p>
    </AuthLayout>
  );
}
