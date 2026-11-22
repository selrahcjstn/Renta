import { Decimal, toMoneyString } from './money.js';

export type RateUnit = 'hour' | 'day' | 'week' | 'month';

const HOUR_MS = 3_600_000;
const UNIT_MS: Record<RateUnit, number> = {
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
  month: 30 * 24 * HOUR_MS,
};

/** How many rate units a period covers, rounding a started unit up. Mirrors the web app's estimate. */
export function billableUnits(start: Date, end: Date, unit: RateUnit): number {
  const ms = end.getTime() - start.getTime();
  return ms > 0 ? Math.ceil(ms / UNIT_MS[unit]) : 0;
}

/**
 * Rate times started units. An estimate only: Renta never charges or collects payment, and the
 * final amount is agreed directly (PRD business rules 8–10).
 */
export function estimate(rate: string, unit: RateUnit, start: Date, end: Date) {
  const units = billableUnits(start, end, unit);
  return { units, total: toMoneyString(new Decimal(rate).times(units)) };
}

/** Whether two periods share any moment. Touching ends (one returns as the next starts) do not overlap. */
export const overlaps = (a: { startsAt: Date; endsAt: Date }, b: { startsAt: Date; endsAt: Date }) =>
  a.startsAt.getTime() < b.endsAt.getTime() && b.startsAt.getTime() < a.endsAt.getTime();
