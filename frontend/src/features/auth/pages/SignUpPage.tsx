import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { Button } from '../../../shared/ui/Button';
import { TextField } from '../../../shared/ui/TextField';
import { AuthLayout, OrDivider } from '../components/AuthLayout';
import { FormAlert } from '../components/FormAlert';
import { GoogleButton } from '../components/GoogleButton';
import { useAuth } from '../context/useAuth';
import { passwordStrength, validateSignUp, type FieldErrors } from '../validation';

const STRENGTH = [
  { label: 'Too short', tone: 'bg-line' },
  { label: 'Okay', tone: 'bg-warning' },
  { label: 'Good', tone: 'bg-success' },
  { label: 'Strong', tone: 'bg-success' },
];

type Field = 'fullName' | 'email' | 'password';

export function SignUpPage() {
  const auth = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(form.password);

  const set = (key: Field) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function run(action: () => Promise<void>) {
    setFormError(null);
    setBusy(true);
    try {
      await action(); // GuestOnly redirects once the session starts.
    } catch (error) {
      const parsed = parseApiError(error);
      setErrors(parsed.fieldErrors as FieldErrors<Field>);
      setFormError(parsed.message);
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateSignUp(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    void run(() => auth.register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password }));
  }

  return (
    <AuthLayout title="Create your account" subtitle="Join Renta to rent from shops and people around you." pose="excited">
      <GoogleButton mode="signup" disabled={busy} onCredential={(credential) => void run(() => auth.loginWithGoogle(credential))} />
      <OrDivider />

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField label="Full name" autoComplete="name" value={form.fullName} onChange={(e) => set('fullName')(e.target.value)} error={errors.fullName} />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={form.email}
          onChange={(e) => set('email')(e.target.value)}
          error={errors.email}
        />
        <div>
          <TextField
            label="Password"
            revealable
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set('password')(e.target.value)}
            error={errors.password}
            hint="8 or more characters with a letter and a number."
          />
          {form.password && (
            <div className="mt-2 flex items-center gap-3" aria-live="polite">
              <div className="flex flex-1 gap-1.5" aria-hidden>
                {[1, 2, 3].map((step) => (
                  <span key={step} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', strength >= step ? STRENGTH[strength]!.tone : 'bg-line')} />
                ))}
              </div>
              <span className="w-16 text-right text-caption font-semibold text-ink-soft">{STRENGTH[strength]!.label}</span>
            </div>
          )}
        </div>
        <Button type="submit" block loading={busy} className="mt-2 rounded-full">
          {busy ? 'Creating your account' : 'Create account'}
          {!busy && <ArrowRight className="size-5" aria-hidden />}
        </Button>
      </form>

      <p className="mt-6 text-center text-body text-ink-soft">
        Already have an account?{' '}
        <Link to={paths.signIn} state={location.state} className="font-semibold text-primary-dark hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
