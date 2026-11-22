import { useState } from 'react';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { useMyRequests, type RequestScope } from '../api/requests-api';
import { RequestCard } from '../components/RequestCard';

const TABS: { scope: RequestScope; label: string }[] = [
  { scope: 'open', label: 'Active' },
  { scope: 'closed', label: 'History' },
];

/** My rentals: requests in progress first, closed ones as history (PRD RENT-10, TRACK-07). */
export function RentalsPage() {
  const [scope, setScope] = useState<RequestScope>('open');
  const requests = useMyRequests(scope);

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">My rentals</h1>
      <div role="tablist" aria-label="Rentals" className="mt-4 inline-flex rounded-full border border-line bg-surface p-1">
        {TABS.map((tab) => (
          <button
            key={tab.scope}
            role="tab"
            type="button"
            aria-selected={scope === tab.scope}
            onClick={() => setScope(tab.scope)}
            className={cx(
              'min-h-10 rounded-full px-5 text-label font-semibold transition-colors',
              scope === tab.scope ? 'bg-primary-tint text-primary-dark' : 'text-ink-soft hover:text-ink',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {requests.isError ? (
        <ErrorState className="mt-4" description="We couldn't load your requests." onRetry={() => void requests.refetch()} />
      ) : !requests.data ? (
        <div className="mt-4 flex flex-col gap-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : requests.data.length === 0 ? (
        <EmptyState
          pose={scope === 'open' ? 'sleepy' : 'empty'}
          title={scope === 'open' ? 'No active rentals.' : 'No past rentals yet.'}
          description="When you send a rental request, you can follow it here."
          action={
            <ButtonLink to={paths.search} variant="secondary">
              Find something to rent
            </ButtonLink>
          }
        />
      ) : (
        <ul role="tabpanel" className="mt-4 flex flex-col gap-3">
          {requests.data.map((request) => (
            <li key={request.id}>
              <RequestCard request={request} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
