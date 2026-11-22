import { Check, CheckCircle2, Circle, FileText, MessageCircle } from 'lucide-react';
import { useParams } from 'react-router';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { formatDateTime, formatPeso, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { BackButton } from '../../../shared/ui/BackLink';
import { ButtonLink } from '../../../shared/ui/Button';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { conversationForShop, getItem, getRental, getShop } from '../../catalog/catalog';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { RequestDetail } from '../components/RequestDetail';
import { STEPS, reachedAt, stepIndex } from '../timeline';
import { paths } from '../../../shared/routing/paths';

/** A rental page: sample rentals show the full tracking demo; anything else is a real request. */
export function RentalDetailPage() {
  const { id = '' } = useParams();
  return getRental(id) ? <SampleRental id={id} /> : <RequestDetail id={id} />;
}

/** Rental tracking (design.md 12.10) with the agreement summary (12.9) on a solid, document-like card. */
function SampleRental({ id }: { id: string }) {
  const rental = getRental(id);
  const item = rental && getItem(rental.itemId);
  const shop = item && getShop(item.shopId);
  if (!rental || !item || !shop) return <NotFoundPage />;

  const current = stepIndex(rental.status);
  const done = rental.status === 'COMPLETED';
  const conversation = conversationForShop(shop.id);
  const pipPose = done ? 'success' : rental.status === 'PENDING' ? 'waiting' : 'excited';

  return (
    <div className="page max-w-5xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={paths.rentals} />
        <h1 className="text-h3 font-bold tracking-tight">Rental tracking</h1>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <section className="surface-card flex items-center gap-3 p-3">
            <ItemThumb categorySlug={item.categorySlug} className="size-18 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <StatusChip status={rental.status} />
              <p className="mt-1 truncate font-semibold">{item.name}</p>
              <p className="truncate text-caption text-ink-soft">{shop.name}</p>
            </div>
          </section>

          {/* Status timeline */}
          <section className="surface-card p-5" aria-labelledby="timeline-title">
            <h2 id="timeline-title" className="text-h4 font-semibold">Progress</h2>
            <ol className="mt-4">
              {STEPS.map((step, i) => {
                const reached = i <= current;
                const active = i === current && !done;
                const at = reachedAt(rental, step.status);
                return (
                  <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0" aria-current={active ? 'step' : undefined}>
                    {i < STEPS.length - 1 && (
                      <span className={cx('absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 rounded-full', i < current ? 'bg-success' : 'bg-line')} aria-hidden />
                    )}
                    <span
                      className={cx(
                        'relative grid size-7 shrink-0 place-items-center rounded-full',
                        reached && !active && 'bg-success text-white',
                        active && 'bg-primary text-white shadow-[0_0_0_6px_rgba(233,67,75,0.15)] animate-pop',
                        !reached && 'border-2 border-line bg-surface text-ink-muted',
                      )}
                    >
                      {reached && !active ? <Check className="size-4" strokeWidth={3} aria-hidden /> : active ? <Circle className="size-2.5 fill-current" aria-hidden /> : null}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className={cx('font-semibold', !reached && 'text-ink-muted')}>
                        {step.title}
                        <span className="sr-only">{reached ? (active ? ' (current step)' : ' (done)') : ' (not yet)'}</span>
                      </p>
                      {at && <p className="tabular text-caption text-ink-soft">{formatDateTime(at)}</p>}
                      {active && <p className="mt-1 text-body text-ink">{step.next}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          {/* Mascot moment */}
          <section className="clay-panel relative flex items-center gap-4 overflow-hidden rounded-xl p-5">
            <PipMascot pose={pipPose} className="w-28 shrink-0" />
            <div>
              <p className="text-h4 font-semibold">{done ? 'All done!' : (STEPS[current]?.title ?? 'In progress')}</p>
              <p className="mt-1 text-body text-ink-soft">{done ? 'Your rental has been marked complete.' : STEPS[current]?.next}</p>
            </div>
          </section>

          {/* Agreement summary: solid and document-like, no glass */}
          <section className="surface-card p-5" aria-labelledby="agreement-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="agreement-title" className="inline-flex items-center gap-2 text-h4 font-semibold">
                <FileText className="size-5 text-agreement-ink" aria-hidden /> Agreement
              </h2>
              {rental.agreementVersion > 0 && <span className="text-caption text-ink-soft">Version {rental.agreementVersion}</span>}
            </div>
            {rental.agreementVersion === 0 ? (
              <p className="mt-3 text-body text-ink-soft">The agreement appears here after the owner accepts your request.</p>
            ) : (
              <>
                <dl className="tabular mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-body">
                  <Detail label="Pickup" value={formatDateTime(rental.startsAt)} />
                  <Detail label="Return" value={formatDateTime(rental.endsAt)} />
                  <Detail label="Rate" value={formatRate(item.rate, item.rateUnit)} />
                  <Detail label="Estimated total" value={formatPeso(rental.estimate)} />
                  <Detail label="Meeting" value={rental.meetup} wide />
                </dl>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Ack who="You" done={rental.renterAck} />
                  <Ack who={shop.name} done={rental.ownerAck} />
                </div>
              </>
            )}
          </section>

          <PaymentNotice />

          <ButtonLink
            to={conversation ? paths.conversation(conversation.id) : paths.messages}
            variant="secondary"
            block
            icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
          >
            Message owner
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cx(wide && 'col-span-2')}>
      <dt className="text-caption text-ink-soft">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

/** Acknowledgment state per party. This records agreement, not payment (design.md section 17). */
function Ack({ who, done }: { who: string; done: boolean }) {
  return (
    <p className={cx('flex items-center gap-2 rounded-md px-3 py-2 text-caption font-semibold', done ? 'bg-success-tint text-success-ink' : 'bg-warning-tint text-warning-ink')}>
      {done ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : <Circle className="size-4 shrink-0" aria-hidden />}
      <span className="truncate">
        {who}: {done ? 'acknowledged' : 'not yet'}
      </span>
    </p>
  );
}
