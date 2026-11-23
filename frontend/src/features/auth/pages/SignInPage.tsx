import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { Button } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { AuthLayout, OrDivider } from '../components/AuthLayout';
import { FormAlert } from '../components/FormAlert';
import { GoogleButton } from '../components/GoogleButton';
import { useAuth } from '../context/useAuth';
import type { SignInNotice } from '../routes/redirect';
import { validateSignIn, type FieldErrors } from '../validation';

export function SignInPage() {
  const auth = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<'email' | 'password'>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const notice = (location.state as SignInNotice | null)?.notice;

  async function run(action: () => Promise<void>) {
    setFormError(null);
    setBusy(true);
    try {
      await action(); // GuestOnly redirects once the session starts.
    } catch (error) {
      setFormError(parseApiError(error).message);
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateSignIn({ email, password });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    void run(() => auth.login(email.trim(), password));
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to message owners, send requests and track your rentals." pose="default">
      <GoogleButton mode="signin" disabled={busy} onCredential={(credential) => void run(() => auth.loginWithGoogle(credential))} />
      <OrDivider />

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {notice && !formError && (
          <p role="status" className="rounded-md border border-success/25 bg-success-tint px-4 py-3 text-body text-success-ink">
            {notice}
          </p>
        )}
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          revealable
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Link to={paths.forgotPassword} state={{ email: email.trim() }} className="-mt-2 self-end text-label font-semibold text-primary-dark hover:underline">
          Forgot password?
        </Link>
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Signing in' : 'Sign in'}
          {!busy && <ArrowRight className="size-5" aria-hidden />}
        </Button>
      </form>

      <p className="mt-6 text-center text-body text-ink-soft">
        New to Renta?{' '}
        <Link to={paths.signUp} state={location.state} className="font-semibold text-primary-dark hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
