import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { formatDateTime } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import { Button } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { Sheet } from '../../../shared/ui/Sheet';
import { TextArea } from '../../../shared/ui/TextArea';
import { useToast } from '../../../shared/ui/Toast';
import { REASONS } from '../../reports/ReportButton';
import { useAdminList, useUpdateReport, type AdminReport } from '../api/admin-api';
import { AdminPageHeader, AdminStatus, FilterBar, useListParams } from '../components/AdminUi';
import { ActionButtons, actionsFor } from '../components/Moderation';

const TARGETS: Record<AdminReport['target']['type'], string> = { item: 'Listing', provider: 'Shop', user: 'Person', message: 'Message', rental: 'Rental' };
const reasonText = (reason: string) => REASONS.find((r) => r.value === reason)?.label ?? reason;

/** The moderation queue (PRD REP-04, ADMIN-05): open reports first, with the actions they may need. */
export function AdminReportsPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('reports', params);
  const data = query.data;

  return (
    <>
      <AdminPageHeader title="Reports" description="Open reports and those under review, newest first. Reporters are told when a report is closed, not what was done." />
      <FilterBar
        params={params}
        onChange={setParams}
        placeholder="What was reported, the reporter, or the details"
        statuses={[
          { value: 'open', label: 'Open' },
          { value: 'reviewing', label: 'Under review' },
          { value: 'resolved', label: 'Resolved' },
          { value: 'dismissed', label: 'Dismissed' },
        ]}
        allLabel="Needs a look"
      />
      {query.isError ? (
        <ErrorState description="We couldn't load the reports." onRetry={() => void query.refetch()} />
      ) : !data ? (
        <Skeleton className="h-64" />
      ) : data.results.length === 0 ? (
        <EmptyState pose="thinking" title={params.q || params.status ? 'Nothing matches' : 'No reports need a look'} description={params.q || params.status ? 'Try other words or another status.' : 'New reports appear here.'} />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.results.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </ul>
          {data.total > data.pageSize && (
            <div className="mt-3 flex justify-center gap-2">
              <Button variant="secondary" size="sm" disabled={data.page <= 1} onClick={() => setParams({ page: data.page - 1 })}>
                Newer
              </Button>
              <Button variant="secondary" size="sm" disabled={data.page * data.pageSize >= data.total} onClick={() => setParams({ page: data.page + 1 })}>
                Older
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function ReportCard({ report }: { report: AdminReport }) {
  const { target, subject } = report;
  const link = target.type === 'item' ? paths.item(target.id) : target.type === 'provider' ? paths.shop(target.id) : null;
  const open = report.status === 'open' || report.status === 'reviewing';

  return (
    <li className="rounded-lg border border-line bg-surface p-4" aria-label={`Report: ${reasonText(report.reason)}`}>
      <div className="flex flex-wrap items-center gap-2">
        <AdminStatus status={report.status} />
        <span className="font-semibold text-ink">{reasonText(report.reason)}</span>
        {report.openOnTarget > 1 && <span className="rounded-full bg-danger-tint px-2.5 py-0.5 text-caption font-semibold text-danger-ink">{report.openOnTarget} open reports on this</span>}
        <span className="tabular ml-auto text-caption text-ink-muted">{formatDateTime(report.createdAt)}</span>
      </div>
      <p className="mt-2 text-body">
        <span className="text-ink-soft">{TARGETS[target.type]}: </span>
        {link ? (
          <Link to={link} className="font-semibold text-ink hover:text-primary-dark">
            {target.label}
          </Link>
        ) : (
          <span className="font-semibold">{target.label}</span>
        )}
      </p>
      {target.detail && <p className={target.type === 'message' ? 'mt-1 rounded-md bg-canvas px-3 py-2 text-body' : 'text-caption text-ink-soft'}>{target.detail}</p>}
      {report.details && <p className="mt-2 whitespace-pre-line text-body text-ink">“{report.details}”</p>}
      <p className="mt-1 text-caption text-ink-soft">
        Reported by {report.reporter.fullName} ({report.reporter.email})
      </p>
      {open && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {subject && <ActionButtons actions={actionsFor({ type: subject.type, id: subject.id, status: subject.status, name: subject.label })} />}
          <ReportStatusButtons report={report} />
        </div>
      )}
    </li>
  );
}

type Next = 'reviewing' | 'resolved' | 'dismissed';
const NEXT: Record<Next, { label: string; done: string; help: string }> = {
  reviewing: { label: 'Start review', done: 'Marked as under review.', help: 'Lets other admins know you are on it.' },
  resolved: { label: 'Resolve', done: 'Report resolved.', help: 'Action was taken, or the problem is fixed. The reporter is thanked.' },
  dismissed: { label: 'Dismiss', done: 'Report dismissed.', help: 'Nothing breaks the rules. The reporter is thanked.' },
};

function ReportStatusButtons({ report }: { report: AdminReport }) {
  const [next, setNext] = useState<Next | null>(null);
  const choices: Next[] = report.status === 'open' ? ['reviewing', 'resolved', 'dismissed'] : ['resolved', 'dismissed'];
  return (
    <>
      <span className="flex flex-wrap gap-1 sm:ml-auto">
        {choices.map((c) => (
          <Button key={c} size="sm" variant={c === 'resolved' ? 'primary' : 'secondary'} onClick={() => setNext(c)}>
            {NEXT[c].label}
          </Button>
        ))}
      </span>
      <Sheet open={next !== null} title={next ? NEXT[next].label : ''} onClose={() => setNext(null)}>
        {next && <StatusForm reportId={report.id} next={next} onDone={() => setNext(null)} />}
      </Sheet>
    </>
  );
}

function StatusForm({ reportId, next, onDone }: { reportId: string; next: Next; onDone: () => void }) {
  const update = useUpdateReport();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await update.mutateAsync({ id: reportId, status: next, note: note.trim() });
      toast.show(NEXT[next].done);
      onDone();
    } catch (e) {
      setError(parseApiError(e).message);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <p className="text-body text-ink-soft">{NEXT[next].help}</p>
      <TextArea label="Note (optional)" hint="Recorded in the audit log." rows={3} maxChars={500} value={note} onChange={(e) => setNote(e.target.value)} error={error ?? undefined} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={update.isPending}>
          {NEXT[next].label}
        </Button>
      </div>
    </form>
  );
}
