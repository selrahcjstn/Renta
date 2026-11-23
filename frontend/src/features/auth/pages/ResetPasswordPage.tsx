import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { resetPassword } from '../api/auth-api';
import { AuthLayout } from '../components/AuthLayout';
import { FormAlert } from '../components/FormAlert';
import { PasswordStrength } from '../components/PasswordStrength';
import { useAuth } from '../context/useAuth';
import type { SignInNotice } from '../routes/redirect';
import { validateNewPassword, type FieldErrors } from '../validation';

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Step two of a password reset: the emailed link opens /reset-password#token=…. The token is read
 * once and removed from the address bar, so it doesn't linger in history or get shared by accident.
 */
export function ResetPasswordPage() {
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') ?? '');
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState<FieldErrors<'password' | 'confirm'>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (location.hash) void navigate({ pathname: location.pathname }, { replace: true });
  }, [location.hash, location.pathname, navigate]);

  if (!TOKEN.test(token)) {
    return (
      <AuthLayout title="This link doesn't work" subtitle="Reset links work once and expire after 30 minutes. Ask for a new one and use the newest email." pose="thinking">
        <ButtonLink to={paths.forgotPassword} block className="rounded-full">
          Ask for a new link
        </ButtonLink>
      </AuthLayout>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateNewPassword(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setFormError(null);
    setBusy(true);
    try {
      await resetPassword(token, form.password);
      // Every session was signed out on the server; end this one too.
      if (auth.status === 'authenticated') await auth.logout();
      const state: SignInNotice = { notice: 'Your password was changed. Sign in with the new one.' };
      await navigate(paths.signIn, { replace: true, state });
    } catch (e) {
      setFormError(parseApiError(e).message);
      setBusy(false);
    }
  }

  const set = (key: 'password' | 'confirm') => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="You'll be signed out on every device and can sign in with the new password." pose="default">
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <div>
          <TextField
            label="New password"
            revealable
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set('password')(e.target.value)}
            error={errors.password}
            hint="8 or more characters with a letter and a number."
          />
          <PasswordStrength password={form.password} />
        </div>
        <TextField label="Confirm new password" revealable autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm')(e.target.value)} error={errors.confirm} />
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Saving' : 'Save new password'}
        </Button>
      </form>
      {formError && (
        <p className="mt-6 text-center text-body text-ink-soft">
          <Link to={paths.forgotPassword} className="font-semibold text-primary-dark hover:underline">
            Ask for a new link
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
