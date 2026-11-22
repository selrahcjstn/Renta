import type { RateUnit } from '../types';

const PESO = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});
const PESO_WHOLE = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const DATE_TIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const TIME = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

/**
 * "33500.00" -> "₱33,500.00". Money arrives as a decimal string and goes straight to Intl, which
 * formats decimal strings exactly, so an amount never passes through a float.
 */
export function formatPeso(amount: string): string {
  return PESO.format(amount as unknown as number);
}

/** "500.00" -> "₱500" when there are no centavos, for compact price tags. */
export function formatPesoShort(amount: string): string {
  return /^\d+(\.0+)?$/.test(amount)
    ? PESO_WHOLE.format(amount as unknown as number)
    : formatPeso(amount);
}

/** "500.00", "day" -> "₱500 / day". Every price shows its rate unit (design.md section 17). */
export function formatRate(amount: string, unit: RateUnit): string {
  return `${formatPesoShort(amount)} / ${unit}`;
}

export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return TIME.format(new Date(iso));
}

/** The time for today's messages, otherwise the date: "2:15 PM", "Nov 20, 2026". */
export function formatWhen(iso: string, now = new Date()): string {
  const date = new Date(iso);
  return date.toDateString() === now.toDateString() ? formatTime(iso) : formatDate(iso);
}

/** Approximate distance, labelled as such: "~850 m", "~2.4 km", "~18 km". */
export function formatDistance(km: number): string {
  if (km < 1) return `~${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `~${km.toFixed(1)} km`;
  return `~${Math.round(km)} km`;
}
