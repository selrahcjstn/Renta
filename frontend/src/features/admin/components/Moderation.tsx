import { useState, type FormEvent } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';
import { TextArea } from '../../../shared/ui/TextArea';
import { useToast } from '../../../shared/ui/Toast';
import { useAdminAction } from '../api/admin-api';

const NOTE_MAX = 500;

/** One moderation step an admin can take, ready for the confirmation dialog. */
export interface ModerationAction {
  /** Button text and dialog title: "Suspend account". */
  label: string;
  /** API path under /admin. */
  path: string;
  /** What will happen, in plain words. */
  consequence: string;
  /** Suspending and hiding need a reason and look destructive; undoing them does not. */
  destructive: boolean;
  done: string;
}

type Subject = { type: 'user' | 'provider' | 'item' | 'review'; id: string; status: string; name: string };

/** What can be done to something in its current state. */
export function actionsFor({ type, id, status, name }: Subject): ModerationAction[] {
  switch (type) {
    case 'user':
      if (status === 'active') {
        return [{ label: 'Suspend account', path: `users/${id}/suspend`, destructive: true, done: 'Account suspended.', consequence: `${name} is signed out at once and can't sign in. Their shop is suspended too.` }];
      }
      if (status === 'suspended') {
        return [{ label: 'Reactivate account', path: `users/${id}/reactivate`, destructive: false, done: 'Account reactivated.', consequence: `${name} can sign in again. Their shop stays suspended until you reactivate it.` }];
      }
      return [];
    case 'provider':
      if (status === 'active' || status === 'paused') {
        return [{ label: 'Suspend shop', path: `shops/${id}/suspend`, destructive: true, done: 'Shop suspended.', consequence: `${name} and its listings disappear from Renta. The owner is told, with your reason.` }];
      }
      if (status === 'suspended') {
        return [{ label: 'Reactivate shop', path: `shops/${id}/reactivate`, destructive: false, done: 'Shop reactivated.', consequence: `${name} becomes visible again. The owner is told.` }];
      }
      return [];
    case 'item':
      return status === 'hidden'
        ? [{ label: 'Restore listing', path: `items/${id}/restore`, destructive: false, done: 'Listing restored as a draft.', consequence: `${name} becomes a draft. It stays private until the owner publishes it.` }]
        : [{ label: 'Hide listing', path: `items/${id}/hide`, destructive: true, done: 'Listing hidden.', consequence: `Renters can't see ${name}. The owner is told, with your reason, and can't publish it until you restore it.` }];
    case 'review':
      return status === 'hidden'
        ? [{ label: 'Show review', path: `reviews/${id}/restore`, destructive: false, done: 'Review shown again.', consequence: 'The review is back on the shop page and counts toward its rating.' }]
        : [{ label: 'Hide review', path: `reviews/${id}/hide`, destructive: true, done: 'Review hidden.', consequence: "The review leaves the shop page and its rating. The author isn't told." }];
  }
}

/** A row's actions as buttons, each opening a confirmation dialog (design.md 12.14). */
export function ActionButtons({ actions }: { actions: ModerationAction[] }) {
  const [open, setOpen] = useState<ModerationAction | null>(null);
  if (actions.length === 0) return null;
  return (
    <>
      <span className="flex flex-wrap gap-1">
        {actions.map((a) => (
          <Button key={a.path} size="sm" variant={a.destructive ? 'danger' : 'secondary'} onClick={() => setOpen(a)}>
            {a.label}
          </Button>
        ))}
      </span>
      <Sheet open={open !== null} title={open?.label ?? ''} onClose={() => setOpen(null)}>
        {open && <ConfirmForm action={open} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  );
}

function ConfirmForm({ action, onDone }: { action: ModerationAction; onDone: () => void }) {
  const run = useAdminAction();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const trimmed = note.trim();
    if (action.destructive && trimmed.length < 3) return setError('Give a short reason. It goes into the audit log.');
    try {
      await run.mutateAsync({ path: action.path, note: trimmed });
      toast.show(action.done);
      onDone();
    } catch (e) {
      setError(parseApiError(e).message);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <p className="text-body text-ink-soft">{action.consequence}</p>
      <TextArea
        label={action.destructive ? 'Reason' : 'Note (optional)'}
        hint="Recorded in the audit log."
        rows={3}
        maxChars={NOTE_MAX}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={error ?? undefined}
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" variant={action.destructive ? 'danger' : 'primary'} loading={run.isPending}>
          {action.label}
        </Button>
      </div>
    </form>
  );
}
