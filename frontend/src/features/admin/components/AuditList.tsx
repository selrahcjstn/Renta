import { formatDateTime } from '../../../shared/lib/format';
import type { AuditEntry } from '../api/admin-api';

const ACTIONS: Record<string, string> = {
  'user.suspend': 'Suspended account',
  'user.reactivate': 'Reactivated account',
  'shop.suspend': 'Suspended shop',
  'shop.reactivate': 'Reactivated shop',
  'item.hide': 'Hid listing',
  'item.restore': 'Restored listing',
  'review.hide': 'Hid review',
  'review.restore': 'Showed review',
  'report.reviewing': 'Started reviewing report',
  'report.resolved': 'Resolved report',
  'report.dismissed': 'Dismissed report',
  'request.cancel': 'Cancelled request',
};

export const actionText = (action: string) => ACTIONS[action] ?? action;

/** A short list of entries, for the overview. */
export function AuditList({ entries }: { entries: AuditEntry[] }) {
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
      {entries.map((entry) => (
        <li key={entry.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-3">
          <span className="tabular shrink-0 text-caption text-ink-muted">{formatDateTime(entry.createdAt)}</span>
          <span className="min-w-0 text-body">
            <span className="font-semibold">{entry.adminName}</span> · {actionText(entry.action)}: {entry.targetLabel}
            {entry.note && <span className="block text-caption text-ink-soft">{entry.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
