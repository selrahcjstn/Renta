import { formatDateTime } from '../../../shared/lib/format';
import { useAdminList } from '../api/admin-api';
import { AdminPageHeader, Cell, ListView, useListParams } from '../components/AdminUi';
import { actionText } from '../components/AuditList';

/** Who did what to what, and why (PRD ADMIN-08). */
export function AdminAuditPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('audit', { page: params.page });
  return (
    <>
      <AdminPageHeader title="Audit log" description="Every admin action, newest first. Entries can't be changed." />
      <ListView
        query={query}
        params={{ page: params.page }}
        onPage={(page) => setParams({ page })}
        label="Audit log"
        columns={['When', 'Admin', 'Action', 'Reason or note']}
        empty="No admin actions yet"
        row={(entry) => (
          <tr key={entry.id}>
            <Cell className="tabular whitespace-nowrap text-ink-soft">{formatDateTime(entry.createdAt)}</Cell>
            <Cell>{entry.adminName}</Cell>
            <Cell>
              <span className="font-semibold">{actionText(entry.action)}</span>
              <span className="block text-caption text-ink-soft">{entry.targetLabel}</span>
            </Cell>
            <Cell className="text-ink-soft">{entry.note ?? '—'}</Cell>
          </tr>
        )}
      />
    </>
  );
}
