import { billableUnits, estimateTotal } from '../../shared/lib/money';
import type { RateUnit } from '../../shared/types';

export interface RequestInput {
  start: string;
  end: string;
  message: string;
}

export type RequestErrors = Partial<Record<keyof RequestInput, string>>;

export const MESSAGE_MAX = 500;

/**
 * Client-side checks for a rental request (PRD RENT-02/03). The server repeats every check and is
 * the one that guards against overlapping confirmed rentals (PRD RENT-08).
 */
export function validateRequest(input: RequestInput, now = new Date()): RequestErrors {
  const errors: RequestErrors = {};
  const start = input.start ? new Date(input.start) : null;
  const end = input.end ? new Date(input.end) : null;

  if (!start || Number.isNaN(start.getTime())) errors.start = 'Choose when you want to pick up the item.';
  else if (start.getTime() < now.getTime() - 60_000) errors.start = 'Pickup must be in the future.';

  if (!end || Number.isNaN(end.getTime())) errors.end = 'Choose when you will return the item.';
  else if (start && end.getTime() <= start.getTime()) errors.end = 'Return must be after pickup.';

  if (input.message.length > MESSAGE_MAX) errors.message = `Keep the message under ${MESSAGE_MAX} characters.`;
  return errors;
}

/** The estimate for a valid period, or null while the dates are incomplete or invalid. */
export function requestEstimate(input: RequestInput, rate: string, unit: RateUnit) {
  if (!input.start || !input.end) return null;
  const units = billableUnits(new Date(input.start), new Date(input.end), unit);
  if (units === 0) return null;
  return { units, total: estimateTotal(rate, units) };
}

/** A value for <input type="datetime-local"> in the viewer's own timezone. */
export function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
