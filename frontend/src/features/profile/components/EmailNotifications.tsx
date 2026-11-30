import { useState } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import type { EmailNotifications as Settings, SessionUser } from '../../../shared/api/types';
import { cx } from '../../../shared/lib/cx';
import { useToast } from '../../../shared/ui/Toast';
import { updateEmailNotifications } from '../api/profile-api';

const KINDS: { key: keyof Settings; label: string; text: string }[] = [
  { key: 'requests', label: 'Rental requests', text: 'New requests, and when one is accepted, declined or cancelled.' },
  { key: 'agreements', label: 'Agreements', text: 'When both of you confirm the rental agreement.' },
  { key: 'reminders', label: 'Return reminders', text: 'A day before an item is due back, and when it’s overdue.' },
  { key: 'messages', label: 'Messages', text: 'When a message is still unread after 15 minutes. At most one an hour per chat.' },
];

/** Which event emails to get (PRD NOTIF-07). Each switch saves at once. */
export function EmailNotifications({ user, onSaved }: { user: SessionUser; onSaved: (user: SessionUser) => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState<keyof Settings | null>(null);

  async function toggle(key: keyof Settings) {
    if (saving) return;
    setSaving(key);
    try {
      onSaved(await updateEmailNotifications({ [key]: !user.emailNotifications[key] }));
    } catch (e) {
      toast.show(parseApiError(e).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
        {KINDS.map(({ key, label, text }) => {
          const on = user.emailNotifications[key];
          return (
            <li key={key} className="flex items-center gap-4 bg-surface px-4 py-3">
              <span className="min-w-0 flex-1">
                <span id={`email-${key}`} className="block font-medium text-ink">
                  {label}
                </span>
                <span className="text-caption text-ink-soft">{text}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-labelledby={`email-${key}`}
                disabled={saving !== null}
                onClick={() => void toggle(key)}
                className={cx(
                  'relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:opacity-60',
                  on ? 'bg-primary' : 'bg-line',
                )}
              >
                <span className={cx('absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow-card transition-transform duration-200', on && 'translate-x-5')} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-caption text-ink-muted">Sign-in codes and password emails always go out, for your account’s safety.</p>
    </>
  );
}
