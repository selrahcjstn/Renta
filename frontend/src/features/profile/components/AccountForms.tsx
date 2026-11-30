import { KeyRound, MailCheck, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import type { SessionUser } from '../../../shared/api/types';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';
import { TextField } from '../../../shared/ui/TextField';
import { useToast } from '../../../shared/ui/Toast';
import { CodeField, ResendCode, useResendWait } from '../../auth/components/CodeField';
import { FormAlert } from '../../auth/components/FormAlert';
import { NewPasswordFields, type NewPassword } from '../../auth/components/NewPasswordFields';
import { validateCode, validateNewPassword } from '../../auth/validation';
import { changePassword, deactivateAccount, requestPasswordChangeCode, resendPasswordChangeCode, updateProfile } from '../api/profile-api';
import { validateDetails } from '../validation';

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

/**
 * Change the password, or set a first one for a Google-only account (PRD AUTH-05). Step 1 takes the
 * current password and the new one twice; step 2 confirms with a code sent by email. Other devices
 * are signed out.
 */
export function PasswordForm({ user, onSaved }: { user: SessionUser; onSaved: (user: SessionUser) => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState<NewPassword>({ password: '', confirm: '' });
  const [errors, setErrors] = useState<{ currentPassword?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);

  const passwords = { currentPassword: user.hasPassword ? current : undefined, newPassword: next.password };

  function close() {
    setOpen(false);
    setChallengeId(null);
    setCurrent('');
    setNext({ password: '', confirm: '' });
    setErrors({});
    setFormError(null);
  }

  function saved(updated: SessionUser) {
    onSaved(updated);
    toast.show(user.hasPassword ? 'Password changed. Other devices were signed out.' : 'Password set. You can now sign in with email too.');
    close();
  }

  if (!open) {
    return (
      <Button variant="secondary" size="sm" className="rounded-full" icon={<KeyRound className="size-4 text-primary" aria-hidden />} onClick={() => setOpen(true)}>
        {user.hasPassword ? 'Change password' : 'Set a password'}
      </Button>
    );
  }

  if (challengeId) {
    return (
      <PasswordCode
        email={user.email}
        challengeId={challengeId}
        onChallenge={setChallengeId}
        confirm={(code) => changePassword({ ...passwords, challengeId, code })}
        onSaved={saved}
        onBack={() => setChallengeId(null)}
      />
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found: typeof errors = validateNewPassword(next);
    if (user.hasPassword && !current) found.currentPassword = 'Enter your current password.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setFormError(null);
    try {
      const answer = await requestPasswordChangeCode(passwords);
      // Development with codes off: no code step.
      if (answer.codeRequired) setChallengeId(answer.challengeId);
      else saved(await changePassword(passwords));
    } catch (e) {
      const parsed = parseApiError(e);
      setErrors({ currentPassword: parsed.fieldErrors.currentPassword, password: parsed.fieldErrors.newPassword });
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
      <NewPasswordFields value={next} errors={errors} onChange={(key, value) => setNext((x) => ({ ...x, [key]: value }))} />
      <p className="text-caption text-ink-soft">We&apos;ll email you a 6-digit code to confirm. Other devices will be signed out.</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={close}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={busy} className="rounded-full px-6">
          {busy ? 'Sending' : 'Send code'}
        </Button>
      </div>
    </form>
  );
}

/** Step 2 of a password change: the emailed code. Its own component so the resend wait starts when it shows. */
function PasswordCode({
  email,
  challengeId,
  onChallenge,
  confirm,
  onSaved,
  onBack,
}: {
  email: string;
  challengeId: string;
  onChallenge: (id: string) => void;
  confirm: (code: string) => Promise<SessionUser>;
  onSaved: (user: SessionUser) => void;
  onBack: () => void;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [wait, restartWait] = useResendWait();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateCode(code);
    setError(found);
    if (found) return;
    setBusy(true);
    setFormError(null);
    try {
      onSaved(await confirm(code));
    } catch (e) {
      setFormError(parseApiError(e).message);
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setFormError(null);
    try {
      onChallenge(await resendPasswordChangeCode(challengeId));
      setResent(true);
      setCode('');
      restartWait();
    } catch (e) {
      setFormError(parseApiError(e).message);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg bg-canvas p-4 animate-rise">
      <div className="flex items-start gap-3" role="status">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-success-ink" aria-hidden />
        <p className="text-body text-ink">
          {resent ? 'We sent a new code. Only the newest one works. ' : ''}
          We sent a 6-digit code to <span className="break-all font-semibold">{email}</span>. It works for 10 minutes. Your password stays the same until you enter it.
        </p>
      </div>
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <CodeField
          value={code}
          onChange={(value) => {
            setCode(value);
            if (error) setError(undefined);
          }}
          error={error}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            Back
          </Button>
          <Button type="submit" size="sm" loading={busy} className="rounded-full px-6">
            {busy ? 'Checking' : 'Confirm and change password'}
          </Button>
        </div>
      </form>
      <ResendCode wait={wait} onResend={() => void resend()} />
    </div>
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
