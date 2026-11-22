import { AlarmClock, Check, Circle, Undo2, PackageCheck, PackageOpen } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { formatDateTime } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { Sheet } from '../../../shared/ui/Sheet';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { useToast } from '../../../shared/ui/Toast';
import { useRental, useRentalAction, type Rental, type RentalAction } from '../api/requests-api';

interface Names {
  renter: string;
  owner: string;
}

/** What each step says, who does it and what it asks before doing it. */
const ACTION: Record<RentalAction, { button: string; icon: ReactNode; confirm: string; done: string }> = {
  handover: {
    button: 'Record handover',
    icon: <PackageOpen className="size-5" aria-hidden />,
    confirm: 'Record that the renter now has the item. The agreement can no longer change and the rental can no longer be cancelled.',
    done: 'Handover recorded. The rental is under way.',
  },
  receive: {
    button: 'I received the item',
    icon: <PackageCheck className="size-5" aria-hidden />,
    confirm: 'Confirm that you have the item. Check it against the agreed condition notes first.',
    done: 'Thanks! You confirmed receiving the item.',
  },
  'acknowledge-return': {
    button: 'I returned the item',
    icon: <Undo2 className="size-5" aria-hidden />,
    confirm: 'Confirm that you gave the item back. The owner then records the return to complete the rental.',
    done: 'Return confirmed on your side.',
  },
  return: {
    button: 'Record return',
    icon: <Undo2 className="size-5" aria-hidden />,
    confirm: 'Record that the item is back with you. This completes the rental.',
    done: 'Return recorded. The rental is complete.',
  },
};

/** Handover, use and return of the item, with the time of every step (PRD 5.9, design.md 12.10). */
export function RentalTracker({ requestId, names }: { requestId: string; names: Names }) {
  const rental = useRental(requestId, true);
  if (rental.isPending) return <Skeleton className="h-56" />;
  if (rental.isError) return <ErrorState description="We couldn't load the rental." onRetry={() => void rental.refetch()} />;
  return <Tracker requestId={requestId} rental={rental.data} names={names} />;
}

function Tracker({ requestId, rental, names }: { requestId: string; rental: Rental; names: Names }) {
  const toast = useToast();
  const act = useRentalAction(requestId);
  const [confirming, setConfirming] = useState<RentalAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const you = (side: 'renter' | 'owner') => (side === rental.role ? 'you' : names[side]);
  const acknowledgeLabel = rental.status === 'COMPLETED' ? 'Confirm the return' : ACTION['acknowledge-return'].button;

  // Renter-side confirmations are optional, so they show only once they happened.
  const steps: { title: string; at: string | null; note?: string }[] = [
    { title: 'Agreement confirmed', at: rental.confirmedAt },
    { title: 'Item handed over', at: rental.releasedAt, note: `recorded by ${you('owner')}` },
    ...(rental.receivedAt ? [{ title: 'Item received', at: rental.receivedAt, note: `confirmed by ${you('renter')}` }] : []),
    ...(rental.returnAckAt ? [{ title: 'Return confirmed by the renter', at: rental.returnAckAt, note: `by ${you('renter')}` }] : []),
    { title: 'Returned and completed', at: rental.completedAt, note: `recorded by ${you('owner')}` },
  ];

  const run = async (action: RentalAction) => {
    setError(null);
    try {
      await act.mutateAsync(action);
      toast.show(ACTION[action].done);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setConfirming(null);
    }
  };

  return (
    <section className="surface-card p-5" aria-labelledby="tracking-title">
      <h2 id="tracking-title" className="text-h4 font-semibold">
        Rental tracking
      </h2>
      {rental.dueAt && rental.status !== 'COMPLETED' && rental.status !== 'CANCELLED' && (
        <p className={cx('mt-2 flex items-center gap-2 rounded-md px-3 py-2 text-body', rental.status === 'OVERDUE' ? 'bg-danger-tint font-semibold text-danger-ink' : 'bg-canvas text-ink-soft')}>
          <AlarmClock className="size-4.5 shrink-0" aria-hidden />
          {rental.status === 'OVERDUE' ? `Overdue: the item was due back ${formatDateTime(rental.dueAt)}.` : `Due back ${formatDateTime(rental.dueAt)}`}
        </p>
      )}

      <ol className="mt-4">
        {steps.map((step, i) => {
          const done = !!step.at;
          const last = i === steps.length - 1;
          return (
            <li key={step.title} className="relative flex gap-4 pb-5 last:pb-0" aria-current={!done && (i === 0 || !!steps[i - 1]?.at) ? 'step' : undefined}>
              {!last && <span className={cx('absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 rounded-full', done ? 'bg-success' : 'bg-line')} aria-hidden />}
              <span className={cx('relative grid size-7 shrink-0 place-items-center rounded-full', done ? 'bg-success text-white' : 'border-2 border-line bg-surface text-ink-muted')}>
                {done ? <Check className="size-4" aria-hidden /> : <Circle className="size-2.5 fill-current" aria-hidden />}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className={cx('font-semibold', !done && 'text-ink-soft')}>{step.title}</p>
                {done && (
                  <p className="tabular text-caption text-ink-soft">
                    {formatDateTime(step.at!)}
                    {step.note && ` · ${step.note}`}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
          {error}
        </p>
      )}
      {rental.actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {rental.actions.map((action, i) => (
            <Button key={action} variant={i === 0 ? 'primary' : 'secondary'} className="flex-1" icon={ACTION[action].icon} disabled={act.isPending} onClick={() => setConfirming(action)}>
              {action === 'acknowledge-return' ? acknowledgeLabel : ACTION[action].button}
            </Button>
          ))}
        </div>
      )}

      <Sheet open={confirming !== null} title={confirming ? (confirming === 'acknowledge-return' ? acknowledgeLabel : ACTION[confirming].button) : ''} onClose={() => setConfirming(null)}>
        {confirming && (
          <>
            <p className="text-body text-ink-soft">{ACTION[confirming].confirm}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirming(null)}>
                Not yet
              </Button>
              <Button className="flex-1" loading={act.isPending} onClick={() => void run(confirming)}>
                Confirm
              </Button>
            </div>
          </>
        )}
      </Sheet>
    </section>
  );
}
