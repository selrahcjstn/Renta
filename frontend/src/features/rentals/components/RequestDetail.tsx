import { CalendarDays, Check, CheckCircle2, Circle, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { formatDateTime, formatPeso, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { Sheet } from '../../../shared/ui/Sheet';
import { ErrorState } from '../../../shared/ui/States';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { useToast } from '../../../shared/ui/Toast';
import { UserAvatar } from '../../../shared/ui/UserAvatar';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { ShopBadge } from '../../owner/components/ShopBadge';
import { availableActions, displayStatus, useRequest, useRequestAction, type RentalRequest, type RequestAction, type RequestStatus } from '../api/requests-api';
import { AgreementSection } from './AgreementSection';
import { RentalTracker } from './RentalTracker';
import { ReportButton } from '../../reports/ReportButton';
import { RentalReviewSection } from '../../reviews/components/RentalReviewSection';

const EVENT_TITLE: Record<RequestStatus, string> = {
  PENDING: 'Request sent',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

/** What happens next, for each side and status. */
function nextStep(request: RentalRequest): string {
  const owner = request.role === 'owner';
  switch (request.status) {
    case 'PENDING':
      return owner ? 'Accept to hold these dates for the renter, or reject the request. Message the renter if you have questions first.' : 'Waiting for the owner to respond.';
    case 'ACCEPTED':
      switch (request.rentalStatus) {
        case 'AGREEMENT_CONFIRMED':
          return owner ? 'Agreement confirmed. Record the handover when the renter picks up the item.' : 'Agreement confirmed. Meet the owner as agreed to pick up the item.';
        case 'ITEM_RELEASED':
        case 'ONGOING':
          return owner ? 'The item is with the renter. Record the return when it comes back.' : 'Enjoy your rental. Return the item by the agreed time.';
        case 'OVERDUE':
          return owner ? 'The agreed return time has passed. Message the renter, and record the return once it is back.' : 'The agreed return time has passed. Please return the item and message the owner.';
        case 'RETURN_PENDING':
          return owner ? 'The renter says the item is back. Record the return to complete the rental.' : 'Waiting for the owner to record the return.';
        case 'COMPLETED':
          return 'This rental is complete. Thank you!';
        case 'CANCELLED':
          return 'This request was cancelled. Nothing else happens.';
      }
      return owner
        ? 'These dates are held for the renter. Review the agreement and agree to it; the renter does the same.'
        : 'The owner accepted. Review the agreement and agree to it; the owner does the same.';
    case 'REJECTED':
      return owner ? 'You rejected this request.' : 'The owner could not take this request. Try other dates or a similar item nearby.';
    case 'CANCELLED':
      return 'This request was cancelled. Nothing else happens.';
  }
}

const CONFIRM: Record<Exclude<RequestAction, 'accept'>, { title: string; body: string; button: string; done: string }> = {
  reject: { title: 'Reject this request?', body: 'The renter will see that you could not take it. This cannot be undone.', button: 'Reject request', done: 'Request rejected.' },
  cancel: { title: 'Cancel this request?', body: 'The dates are released and the request moves to history. This cannot be undone.', button: 'Cancel request', done: 'Request cancelled.' },
};

/** A real rental request, for its renter or the item's owner (PRD RENT-04/05/07/10). */
export function RequestDetail({ id }: { id: string }) {
  const query = useRequest(id);
  if (query.isPending) return <PageLoader />;
  if (query.isError) {
    const status = parseApiError(query.error).status;
    return status === 404 || status === 400 ? <NotFoundPage /> : <ErrorState onRetry={() => void query.refetch()} />;
  }
  return <RequestView request={query.data} />;
}

function RequestView({ request }: { request: RentalRequest }) {
  const toast = useToast();
  const action = useRequestAction(request.id);
  const [confirming, setConfirming] = useState<Exclude<RequestAction, 'accept'> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const actions = availableActions(request);
  const owner = request.role === 'owner';
  const closed = request.status === 'REJECTED' || request.status === 'CANCELLED' || request.rentalStatus === 'COMPLETED';
  // Once accepted there is an agreement; it shows the agreed details instead of the estimate.
  const agreed = request.rentalStatus !== null;
  // Tracking starts once both sides agreed.
  const tracking = agreed && request.rentalStatus !== 'AGREEMENT_PENDING' && request.rentalStatus !== 'CANCELLED';

  const run = async (name: RequestAction, done: string) => {
    setError(null);
    try {
      await action.mutateAsync(name);
      toast.show(done);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setConfirming(null);
    }
  };

  return (
    <div className="page max-w-5xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={owner ? paths.owner : paths.rentals} />
        <h1 className="text-h3 font-bold tracking-tight">{owner ? 'Rental request' : 'Your request'}</h1>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <section className="surface-card flex items-center gap-3 p-3">
            <ItemThumb categorySlug={request.item.categorySlug} photoUrl={request.item.coverUrl} muted={closed} className="size-18 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <StatusChip status={displayStatus(request)} />
              <p className="mt-1 truncate font-semibold">
                <Link to={paths.item(request.item.id)} className="hover:text-primary-dark">
                  {request.item.name}
                </Link>
              </p>
              <p className="tabular text-caption text-ink-soft">{formatRate(request.item.rentalRate, request.item.rateUnit)}</p>
            </div>
          </section>

          {/* Who is on the other side */}
          <section className="surface-card flex items-center gap-3 p-4" aria-label={owner ? 'Renter' : 'Shop'}>
            {owner ? (
              <UserAvatar name={request.renter.fullName} src={request.renter.avatarUrl} className="size-12 rounded-full text-body-lg" />
            ) : (
              <ShopBadge name={request.shop.name} logoUrl={request.shop.logoUrl} className="size-12 rounded-md text-body-lg" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-caption text-ink-soft">{owner ? 'Requested by' : 'Rented from'}</p>
              {owner ? (
                <p className="truncate font-semibold">{request.renter.fullName}</p>
              ) : (
                <Link to={paths.shop(request.shop.id)} className="block truncate font-semibold hover:text-primary-dark">
                  {request.shop.name}
                </Link>
              )}
              {!owner && request.shop.area && <p className="truncate text-caption text-ink-soft">{request.shop.area}</p>}
            </div>
          </section>

          <section className="surface-card p-5" aria-labelledby="history-title">
            <h2 id="history-title" className="text-h4 font-semibold">
              Progress
            </h2>
            <ol className="mt-4">
              {request.events.map((event, i) => {
                const last = i === request.events.length - 1;
                const bad = event.status === 'REJECTED' || event.status === 'CANCELLED';
                return (
                  <li key={`${event.status}-${event.at}`} className="relative flex gap-4 pb-5 last:pb-0" aria-current={last ? 'step' : undefined}>
                    {!last && <span className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 rounded-full bg-success" aria-hidden />}
                    <span className={cx('relative grid size-7 shrink-0 place-items-center rounded-full text-white', bad ? 'bg-danger' : 'bg-success')}>
                      {bad ? <X className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="font-semibold">{EVENT_TITLE[event.status]}</p>
                      <p className="tabular text-caption text-ink-soft">
                        {formatDateTime(event.at)} · by {event.by === request.role ? 'you' : event.by === 'renta' ? 'Renta' : event.by === 'owner' ? request.shop.name : request.renter.fullName}
                      </p>
                    </div>
                  </li>
                );
              })}
              {!closed && (
                <li className="relative flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-line bg-surface text-ink-muted">
                    <Circle className="size-2.5 fill-current" aria-hidden />
                  </span>
                  <p className="pt-0.5 text-body text-ink-soft">{nextStep(request)}</p>
                </li>
              )}
            </ol>
            {closed && <p className="mt-4 text-body text-ink-soft">{nextStep(request)}</p>}
          </section>

          {tracking && <RentalTracker requestId={request.id} names={{ renter: request.renter.fullName, owner: request.shop.name }} />}
          {request.rentalStatus === 'COMPLETED' && <RentalReviewSection requestId={request.id} shopName={request.shop.name} role={request.role} />}
          <ReportButton targetType="rental" targetId={request.id} label="Report a problem" className="self-start" />
        </div>

        <div className="flex flex-col gap-5">
          {agreed && <AgreementSection requestId={request.id} names={{ renter: request.renter.fullName, owner: request.shop.name }} />}

          <section className="surface-card p-5" aria-labelledby="details-title">
            <h2 id="details-title" className="text-h4 font-semibold">
              {agreed ? 'Original request' : 'Request details'}
            </h2>
            <dl className="mt-3 grid gap-3 text-body">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <dt className="text-caption text-ink-soft">Pickup</dt>
                  <dd className="tabular font-semibold">{formatDateTime(request.startsAt)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <dt className="text-caption text-ink-soft">Return</dt>
                  <dd className="tabular font-semibold">{formatDateTime(request.endsAt)}</dd>
                </div>
              </div>
              {!agreed && (
                <div>
                  <dt className="text-caption text-ink-soft">Estimated amount</dt>
                  <dd className="tabular">
                    <span className="text-h3 font-bold">{formatPeso(request.estimate.total)}</span>{' '}
                    <span className="text-caption text-ink-soft">
                      {formatRate(request.item.rentalRate, request.item.rateUnit)} × {request.estimate.units}
                    </span>
                  </dd>
                </div>
              )}
              {!agreed && request.item.depositAmount && (
                <div>
                  <dt className="text-caption text-ink-soft">Deposit (arranged with the owner)</dt>
                  <dd className="tabular font-semibold">{formatPeso(request.item.depositAmount)}</dd>
                </div>
              )}
              {request.message && (
                <div>
                  <dt className="text-caption text-ink-soft">{owner ? 'Message from the renter' : 'Your message'}</dt>
                  <dd className="mt-1 whitespace-pre-line rounded-md bg-canvas px-3 py-2">{request.message}</dd>
                </div>
              )}
            </dl>
          </section>

          {!agreed && (
            <PaymentNotice>{`Renta does not collect payment. The estimate is a guide; you and the ${owner ? 'renter' : 'owner'} agree on the final amount and pay directly.`}</PaymentNotice>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
              {error}
            </p>
          )}

          <ButtonLink
            to={paths.startConversation({ request: request.id })}
            variant="secondary"
            icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
          >
            {owner ? `Message ${request.renter.fullName}` : `Message ${request.shop.name}`}
          </ButtonLink>

          {actions.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {actions.includes('accept') && (
                <Button className="flex-1" loading={action.isPending && action.variables === 'accept'} disabled={action.isPending} icon={<CheckCircle2 className="size-5" aria-hidden />} onClick={() => void run('accept', 'Request accepted. The dates are held.')}>
                  Accept
                </Button>
              )}
              {actions.includes('reject') && (
                <Button variant="secondary" className="flex-1" disabled={action.isPending} onClick={() => setConfirming('reject')}>
                  Reject
                </Button>
              )}
              {actions.includes('cancel') && (
                <Button variant="secondary" className="flex-1" disabled={action.isPending} onClick={() => setConfirming('cancel')}>
                  Cancel request
                </Button>
              )}
            </div>
          )}

          {request.status === 'PENDING' && !owner && <PipMascot pose="waiting" className="mx-auto w-36" />}
        </div>
      </div>

      <Sheet open={confirming !== null} title={confirming ? CONFIRM[confirming].title : ''} onClose={() => setConfirming(null)}>
        {confirming && (
          <>
            <p className="text-body text-ink-soft">{CONFIRM[confirming].body}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirming(null)}>
                Keep it
              </Button>
              <Button className="flex-1" loading={action.isPending} onClick={() => void run(confirming, CONFIRM[confirming].done)}>
                {CONFIRM[confirming].button}
              </Button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
