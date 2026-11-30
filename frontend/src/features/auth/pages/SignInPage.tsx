import { ArrowRight, MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { Button } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { resendSignInCode } from '../api/auth-api';
import { AuthLayout, OrDivider } from '../components/AuthLayout';
import { CodeField, ResendCode, useResendWait } from '../components/CodeField';
import { FormAlert } from '../components/FormAlert';
import { GoogleButton } from '../components/GoogleButton';
import { useAuth } from '../context/useAuth';
import type { SignInNotice } from '../routes/redirect';
import { validateCode, validateSignIn, type FieldErrors } from '../validation';

export function SignInPage() {
  const auth = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<'email' | 'password'>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<{ id: string; email: string } | null>(null);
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
    void run(async () => {
      const needed = await auth.login(email.trim(), password);
      if (!needed) return;
      setChallenge({ id: needed.challengeId, email: email.trim() });
      setBusy(false);
    });
  }

  if (challenge) {
    return (
      <SignInCode
        email={challenge.email}
        challengeId={challenge.id}
        onBack={() => {
          setChallenge(null);
          setPassword('');
        }}
      />
    );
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

/** A correct password on a browser Renta doesn't remember: confirm with the emailed code (PRD AUTH-08). */
function SignInCode({ email, challengeId: first, onBack }: { email: string; challengeId: string; onBack: () => void }) {
  const auth = useAuth();
  const [challengeId, setChallengeId] = useState(first);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, restartWait] = useResendWait();
  const [resent, setResent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateCode(code);
    setError(found);
    if (found) return;
    setFormError(null);
    setBusy(true);
    try {
      await auth.verifySignInCode(challengeId, code); // GuestOnly redirects once the session starts.
    } catch (e) {
      setFormError(parseApiError(e).message);
      setBusy(false);
    }
  }

  async function resend() {
    if (wait > 0) return;
    setFormError(null);
    try {
      setChallengeId((await resendSignInCode(challengeId)).challengeId);
      restartWait();
      setResent(true);
      setCode('');
    } catch (e) {
      setFormError(parseApiError(e).message);
    }
  }

  return (
    <AuthLayout title="Check your email" subtitle="This browser is new to us, so we sent a code to make sure it's you." pose="default">
      <div className="clay-panel mb-5 flex items-start gap-3 rounded-xl p-4" role="status">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-success-ink" aria-hidden />
        <p className="text-body text-ink">
          {resent ? 'We sent a new code. Only the newest one works. ' : ''}
          We sent a 6-digit code to <span className="break-all font-semibold">{email}</span>. It works for 10 minutes. After you enter it, Renta remembers this browser for 30 days.
        </p>
      </div>
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <CodeField
          value={code}
          onChange={(next) => {
            setCode(next);
            if (error) setError(undefined);
          }}
          error={error}
        />
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Checking' : 'Confirm and sign in'}
        </Button>
      </form>
      <ResendCode wait={wait} onResend={() => void resend()} />
      <p className="mt-2 text-center text-body text-ink-soft">
        Not you?{' '}
        <button type="button" onClick={onBack} className="font-semibold text-primary-dark hover:underline">
          Use a different account
        </button>
      </p>
    </AuthLayout>
  );
}
