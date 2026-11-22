import { useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { useIncomingRequests, type RentalRequest } from '../../rentals/api/requests-api';
import { RequestCard } from '../../rentals/components/RequestCard';

const ORDER: Record<RentalRequest['status'], number> = { PENDING: 0, ACCEPTED: 1, REJECTED: 2, CANCELLED: 2 };

/** Requests for my items (PRD RENT-04): pending ones first, closed ones on demand. */
export function RequestsSection() {
  const requests = useIncomingRequests();
  const [showClosed, setShowClosed] = useState(false);

  const all = [...(requests.data ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const open = all.filter((r) => ORDER[r.status] < 2);
  const closed = all.filter((r) => ORDER[r.status] === 2);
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

/** How many requests wait for my answer, for the dashboard counter. */
export function usePendingCount(): string {
  const requests = useIncomingRequests();
  return requests.data ? String(requests.data.filter((r) => r.status === 'PENDING').length) : '—';
}
