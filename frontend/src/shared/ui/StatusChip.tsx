import {
  AlarmClock,
  Ban,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  FileSignature,
  Handshake,
  Hourglass,
  PackageCheck,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { RentalStatus } from '../types';
import { cx } from '../lib/cx';

type ChipStatus = RentalStatus | 'AVAILABLE' | 'UNAVAILABLE';

const STATUS: Record<ChipStatus, { label: string; tone: string; icon: LucideIcon }> = {
  AVAILABLE: { label: 'Available', tone: 'bg-success-tint text-success-ink', icon: CheckCircle2 },
  UNAVAILABLE: { label: 'Unavailable', tone: 'bg-[#f1eff4] text-ink-soft', icon: Ban },
  PENDING: { label: 'Pending', tone: 'bg-warning-tint text-warning-ink', icon: Hourglass },
  ACCEPTED: { label: 'Accepted', tone: 'bg-info-tint text-info-ink', icon: Handshake },
  AGREEMENT_PENDING: { label: 'Agreement pending', tone: 'bg-lavender-light text-agreement-ink', icon: FileSignature },
  AGREEMENT_CONFIRMED: { label: 'Confirmed', tone: 'bg-success-tint text-success-ink', icon: CheckCircle2 },
  ITEM_RELEASED: { label: 'Item released', tone: 'bg-info-tint text-info-ink', icon: PackageCheck },
  ONGOING: { label: 'Ongoing', tone: 'bg-info-tint text-info-ink', icon: CircleDot },
  RETURN_PENDING: { label: 'Return pending', tone: 'bg-warning-tint text-warning-ink', icon: RotateCcw },
  OVERDUE: { label: 'Overdue', tone: 'bg-danger-tint text-danger-ink', icon: AlarmClock },
  COMPLETED: { label: 'Completed', tone: 'bg-success-tint text-success-ink', icon: CheckCircle2 },
  REJECTED: { label: 'Rejected', tone: 'bg-danger-tint text-danger-ink', icon: XCircle },
  CANCELLED: { label: 'Cancelled', tone: 'bg-danger-tint text-danger-ink', icon: CircleDashed },
};

export function statusLabel(status: ChipStatus): string {
  return STATUS[status].label;
}

/** Color is always paired with an icon and text (design.md 10.10). */
export function StatusChip({ status, className }: { status: ChipStatus; className?: string }) {
  const { label, tone, icon: Icon } = STATUS[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold',
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.25} aria-hidden />
      {label}
    </span>
  );
}
