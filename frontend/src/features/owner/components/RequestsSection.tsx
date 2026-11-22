import { useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { OUT_STATUSES, useIncomingRequests, type RentalRequest } from '../../rentals/api/requests-api';
import { RequestCard } from '../../rentals/components/RequestCard';

const ORDER: Record<RentalRequest['status'], number> = { PENDING: 0, ACCEPTED: 1, REJECTED: 2, CANCELLED: 2 };
/** Pending first, then rentals in progress; finished ones are past requests. */
const rank = (r: RentalRequest) => (r.rentalStatus === 'COMPLETED' || r.rentalStatus === 'CANCELLED' ? 2 : ORDER[r.status]);

/** Requests for my items (PRD RENT-04): pending ones first, closed ones on demand. */
export function RequestsSection() {
  const requests = useIncomingRequests();
  const [showClosed, setShowClosed] = useState(false);

  const all = [...(requests.data ?? [])].sort((a, b) => rank(a) - rank(b));
  const open = all.filter((r) => rank(r) < 2);
  const closed = all.filter((r) => rank(r) === 2);
  const shown = showClosed ? all : open;

  return (
    <section className="mt-8" aria-labelledby="requests-title">
      <h2 id="requests-title" className="text-h4 font-semibold">
        Rental requests
      </h2>
      {requests.isError ? (
        <ErrorState className="mt-3" description="We couldn't load your requests." onRetry={() => void requests.refetch()} />
      ) : !requests.data ? (
        <Skeleton className="mt-3 h-24" />
      ) : (
        <>
          {shown.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-surface px-5 py-6 text-center text-body text-ink-soft">
              No open requests. When a renter asks for one of your items, it shows up here.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 lg:grid-cols-2">
              {shown.map((request) => (
                <li key={request.id}>
                  <RequestCard request={request} />
                </li>
              ))}
            </ul>
          )}
          {closed.length > 0 && (
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowClosed((v) => !v)}>
              {showClosed ? 'Hide past requests' : `Show past requests (${closed.length})`}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

/** Dashboard counters: requests waiting for my answer, and items out with renters (PRD TRACK-03). */
export function useRequestCounts(): { pending: string; ongoing: string } {
  const requests = useIncomingRequests();
  if (!requests.data) return { pending: '—', ongoing: '—' };
  return {
    pending: String(requests.data.filter((r) => r.status === 'PENDING').length),
    ongoing: String(requests.data.filter((r) => r.rentalStatus && OUT_STATUSES.includes(r.rentalStatus)).length),
  };
}
