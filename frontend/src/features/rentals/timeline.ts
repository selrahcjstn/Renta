import type { Rental, RentalStatus } from '../../shared/types';

/** The happy path a rental moves along (PRD 5.9). Side exits are REJECTED, CANCELLED and OVERDUE. */
export const STEPS: { status: RentalStatus; title: string; next: string }[] = [
  { status: 'PENDING', title: 'Request sent', next: 'Waiting for the owner to respond.' },
  { status: 'ACCEPTED', title: 'Owner accepted', next: 'Discuss the details in messages.' },
  { status: 'AGREEMENT_CONFIRMED', title: 'Agreement confirmed', next: 'Meet the owner to pick up the item.' },
  { status: 'ITEM_RELEASED', title: 'Item handed over', next: 'Enjoy your rental. Return it on time.' },
  { status: 'RETURN_PENDING', title: 'Returned', next: 'Waiting for the owner to confirm the return.' },
  { status: 'COMPLETED', title: 'Completed', next: 'All done! Your rental has been marked complete.' },
];

/** Where a status sits on the step list. AGREEMENT_PENDING counts as ACCEPTED, ONGOING as ITEM_RELEASED. */
export function stepIndex(status: RentalStatus): number {
  const alias: Partial<Record<RentalStatus, RentalStatus>> = {
    AGREEMENT_PENDING: 'ACCEPTED',
    ONGOING: 'ITEM_RELEASED',
    OVERDUE: 'ITEM_RELEASED',
  };
  return STEPS.findIndex((s) => s.status === (alias[status] ?? status));
}

/** When each step was reached, from the recorded history. */
export function reachedAt(rental: Rental, status: RentalStatus): string | undefined {
  return rental.history.find((h) => h.status === status)?.at;
}

export const isClosed = (status: RentalStatus) =>
  status === 'COMPLETED' || status === 'REJECTED' || status === 'CANCELLED';
