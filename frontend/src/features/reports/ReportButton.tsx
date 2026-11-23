import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '../../shared/api/client';
import { parseApiError } from '../../shared/api/errors';
import { cx } from '../../shared/lib/cx';
import { paths } from '../../shared/routing/paths';
import { Button } from '../../shared/ui/Button';
import { Sheet } from '../../shared/ui/Sheet';
import { TextArea } from '../../shared/ui/TextArea';
import { useToast } from '../../shared/ui/Toast';
import { useAuth } from '../auth/context/useAuth';

export type ReportTarget = 'item' | 'provider' | 'user' | 'message' | 'rental';

/** Reasons, as the API names them, in plain words. */
export const REASONS = [
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'misleading', label: 'Misleading or wrong information' },
  { value: 'unsafe', label: 'Unsafe or illegal item' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'spam', label: 'Spam' },
  { value: 'item_problem', label: 'Problem with the item or rental' },
  { value: 'other', label: 'Something else' },
] as const;

const DETAILS_MAX = 1000;

interface ReportButtonProps {
  targetType: ReportTarget;
  targetId: string;
  /** "Report listing", "Report a problem", … */
  label: string;
  className?: string;
}

/**
 * Report something to the Renta team (PRD REP-03). The reported side is not told. Signed-out
 * visitors are asked to sign in first.
 */
export function ReportButton({ targetType, targetId, label, className }: ReportButtonProps) {
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const start = () => {
    if (auth.status !== 'authenticated') return void navigate(paths.signIn, { state: { from: pathname } });
    setOpen(true);
  };

  return (
    <>
      <button type="button" onClick={start} className={cx('inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-caption font-semibold text-ink-soft hover:text-danger-ink', className)}>
        <Flag className="size-4" aria-hidden />
        {label}
      </button>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        {open && <ReportForm targetType={targetType} targetId={targetId} onDone={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}

function ReportForm({ targetType, targetId, onDone }: { targetType: ReportTarget; targetId: string; onDone: () => void }) {
  const toast = useToast();
  const name = useId();
  const [reason, setReason] = useState<string>('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: async () => api.post('/reports', { targetType, targetId, reason, details: details.trim() || null }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!reason) return setError('Choose a reason.');
    if (details.length > DETAILS_MAX) return setError(`Keep the details under ${DETAILS_MAX} characters.`);
    try {
      await send.mutateAsync();
      toast.show('Thanks. Our team will look into it.');
      onDone();
    } catch (e) {
      setError(parseApiError(e).message);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <p className="text-body text-ink-soft">Tell us what is wrong. The other person is not told who reported them.</p>
      <fieldset>
        <legend className="text-label font-semibold text-ink">Reason</legend>
        <div className="mt-2 flex flex-col gap-1">
          {REASONS.map((r) => (
            <label key={r.value} className={cx('flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3', reason === r.value ? 'border-primary bg-primary-tint' : 'border-line hover:bg-canvas')}>
              <input type="radio" name={name} value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-primary" />
              <span className="text-body">{r.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea label="Details (optional)" rows={3} maxChars={DETAILS_MAX} value={details} onChange={(e) => setDetails(e.target.value)} />
      {error && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
          {error}
        </p>
      )}
      <Button type="submit" block loading={send.isPending}>
        Send report
      </Button>
    </form>
  );
}
