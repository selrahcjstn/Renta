import { KeyRound, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import type { SessionUser } from '../../../shared/api/types';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';
import { TextField } from '../../../shared/ui/TextField';
import { useToast } from '../../../shared/ui/Toast';
import { FormAlert } from '../../auth/components/FormAlert';
import { PASSWORD_RULE } from '../../auth/validation';
import { changePassword, deactivateAccount, updateProfile } from '../api/profile-api';
import { validateDetails } from '../validation';

export function Card({ title, description, children, tone = 'default' }: { title: string; description?: string; children: ReactNode; tone?: 'default' | 'danger' }) {
  return (
    <section className={tone === 'danger' ? 'rounded-xl border border-danger/20 bg-danger-tint/50 p-5' : 'surface-card p-5'} aria-label={title}>
      <h2 className={tone === 'danger' ? 'text-h4 font-semibold text-danger-ink' : 'text-h4 font-semibold text-ink'}>{title}</h2>
      {description && <p className="mt-1 text-body text-ink-soft">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Name and phone. Email is shown but cannot be changed yet. */
export function DetailsForm({ user, onSaved }: { user: SessionUser; onSaved: (user: SessionUser) => void }) {
  const toast = useToast();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = fullName.trim() !== user.fullName || phone.trim() !== (user.phone ?? '');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateDetails({ fullName, phone });
    setErrors(found);
    if (Object.keys(found).length > 0 || !dirty) return;
    setBusy(true);
    setFormError(null);
    try {
      onSaved(await updateProfile({ fullName: fullName.trim(), phone: phone.trim() || null }));
      toast.show('Your details are saved.');
    } catch (e) {
      const parsed = parseApiError(e);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {formError && (
        <div className="sm:col-span-2">
          <FormAlert>{formError}</FormAlert>
        </div>
      )}
      <TextField label="Full name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} error={errors.fullName} />
      <TextField
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="+63 917 123 4567"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.phone}
        hint="Optional. Not shown to other people yet."
      />
      <TextField label="Email" value={user.email} readOnly disabled className="sm:col-span-2" hint="Email can't be changed yet." />
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" size="sm" loading={busy} disabled={!dirty} className="rounded-full px-6">
          Save changes
        </Button>
      </div>
    </form>
  );
}

/** Change the password, or set a first one for a Google-only account. Other devices are signed out. */
export function PasswordForm({ user, onSaved }: { user: SessionUser; onSaved: (user: SessionUser) => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<{ currentPassword?: string; newPassword?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <Button variant="secondary" size="sm" className="rounded-full" icon={<KeyRound className="size-4 text-primary" aria-hidden />} onClick={() => setOpen(true)}>
        {user.hasPassword ? 'Change password' : 'Set a password'}
      </Button>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found: typeof errors = {};
    if (user.hasPassword && !current) found.currentPassword = 'Enter your current password.';
    if (!PASSWORD_RULE.test(next)) found.newPassword = 'Use 8 or more characters with a letter and a number.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setFormError(null);
    try {
      onSaved(await changePassword({ currentPassword: user.hasPassword ? current : undefined, newPassword: next }));
      toast.show(user.hasPassword ? 'Password changed. Other devices were signed out.' : 'Password set. You can now sign in with email too.');
      setOpen(false);
      setCurrent('');
      setNext('');
    } catch (e) {
      const parsed = parseApiError(e);
      setErrors({ currentPassword: parsed.fieldErrors.currentPassword, newPassword: parsed.fieldErrors.newPassword });
      setFormError(parsed.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 rounded-lg bg-canvas p-4 animate-rise">
      {formError && <FormAlert>{formError}</FormAlert>}
      {user.hasPassword && (
        <TextField label="Current password" revealable autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.currentPassword} />
      )}
      <TextField
        label={user.hasPassword ? 'New password' : 'Password'}
        revealable
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        error={errors.newPassword}
        hint="8 or more characters with a letter and a number. Other devices will be signed out."
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={busy} className="rounded-full px-6">
          {user.hasPassword ? 'Update password' : 'Set password'}
        </Button>
      </div>
    </form>
  );
}

/** Deactivation with a confirmation sheet (design.md 10.12: destructive actions need a clear confirmation). */
export function DeactivateAccount({ user, onDeactivated }: { user: SessionUser; onDeactivated: () => void }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (user.hasPassword && !password) return setError('Enter your password to confirm.');
    setBusy(true);
    setError(null);
    try {
      await deactivateAccount(user.hasPassword ? password : undefined);
      onDeactivated();
    } catch (e) {
      setError(parseApiError(e).message);
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="danger" size="sm" className="rounded-full" icon={<ShieldAlert className="size-4" aria-hidden />} onClick={() => setOpen(true)}>
        Deactivate account
      </Button>
      <Sheet open={open} title="Deactivate your account?" onClose={() => setOpen(false)}>
        <form noValidate onSubmit={confirm} className="flex flex-col gap-4">
          <ul className="list-disc space-y-1 pl-5 text-body text-ink-soft">
            <li>You will be signed out on every device and can't sign in again.</li>
            <li>If you have a shop, it will be closed and its listings hidden.</li>
            <li>Rental history stays on record, as the PRD requires.</li>
            <li>You can't deactivate while you have open rental requests.</li>
          </ul>
          {error && <FormAlert>{error}</FormAlert>}
          {user.hasPassword && (
            <TextField label="Password" revealable autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="danger" loading={busy}>
              Deactivate account
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
