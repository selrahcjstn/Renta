import { Archive, Ban, CheckCircle2, EyeOff, PencilLine, type LucideIcon } from 'lucide-react';
import { cx } from '../../../shared/lib/cx';
import type { ListingStatus } from '../api/items-api';

const STATUS: Record<ListingStatus, { label: string; tone: string; icon: LucideIcon }> = {
  draft: { label: 'Draft', tone: 'bg-[#f1eff4] text-ink-soft', icon: PencilLine },
  active: { label: 'Published', tone: 'bg-success-tint text-success-ink', icon: CheckCircle2 },
  unavailable: { label: 'Unavailable', tone: 'bg-warning-tint text-warning-ink', icon: Ban },
  archived: { label: 'Archived', tone: 'bg-[#f1eff4] text-ink-muted', icon: Archive },
  hidden: { label: 'Hidden by moderator', tone: 'bg-danger-tint text-danger-ink', icon: EyeOff },
};

/** A listing's status for its owner: always icon plus text (design.md 10.10). */
export function ListingStatusChip({ status, className }: { status: ListingStatus; className?: string }) {
  const { label, tone, icon: Icon } = STATUS[status];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold', tone, className)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
