import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { paths } from '../../../shared/routing/paths';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { useAdminSummary } from '../api/admin-api';
import { AdminPageHeader } from '../components/AdminUi';
import { AuditList } from '../components/AuditList';

/** Platform summary and recent admin activity (PRD ADMIN-01). */
export function AdminOverviewPage() {
  const summary = useAdminSummary();
  if (summary.isError) return <ErrorState description="We couldn't load the summary." onRetry={() => void summary.refetch()} />;
  if (!summary.data) return <Skeleton className="h-80" />;
  const s = summary.data;

  return (
    <>
      <AdminPageHeader title="Overview" description="What is happening on Renta right now." />
      <Link
        to={paths.adminReports}
        className="mb-4 flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-primary"
      >
        <span className="tabular text-h2 font-bold text-ink">{s.openReports}</span>
        <span className="flex-1 text-body font-semibold text-ink">{s.openReports === 1 ? 'report needs' : 'reports need'} a look</span>
        <ArrowRight className="size-5 text-ink-soft" aria-hidden />
      </Link>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Accounts" value={s.users.total} flag={s.users.flagged} flagLabel="suspended" to={paths.adminUsers} />
        <Stat label="Shops" value={s.shops.total} flag={s.shops.flagged} flagLabel="suspended" to={paths.adminShops} />
        <Stat label="Listings" value={s.listings.total} flag={s.listings.flagged} flagLabel="hidden" to={paths.adminListings} />
        <Stat label="Rentals" value={s.rentals.total} flag={s.rentals.flagged} flagLabel="overdue" extra={`${s.rentalsOut} out now`} to={paths.adminRentals} />
      </dl>
      <section aria-labelledby="recent" className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 id="recent" className="text-h4 font-semibold text-ink">
            Recent admin actions
          </h2>
          <Link to={paths.adminAudit} className="text-label font-semibold text-primary-dark hover:underline">
            Full audit log
          </Link>
        </div>
        {s.recentActions.length === 0 ? <p className="text-body text-ink-soft">No admin actions yet.</p> : <AuditList entries={s.recentActions} />}
      </section>
    </>
  );
}

function Stat({ label, value, flag, flagLabel, extra, to }: { label: string; value: number; flag: number; flagLabel: string; extra?: string; to: string }) {
  return (
    <Link to={to} className="rounded-lg border border-line bg-surface p-4 hover:border-primary">
      <dt className="text-label font-semibold text-ink-soft">{label}</dt>
      <dd className="tabular text-h2 font-bold text-ink">{value}</dd>
      <dd className="text-caption text-ink-soft">
        <span className={flag > 0 ? 'font-semibold text-danger-ink' : undefined}>
          {flag} {flagLabel}
        </span>
        {extra && ` · ${extra}`}
      </dd>
    </Link>
  );
}
