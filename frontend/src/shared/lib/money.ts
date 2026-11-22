import type { RateUnit } from '../types';

/** Mirrors backend MONEY_PATTERN: up to 8 digits and 2 decimals, as text. Money never becomes a float. */
export const MONEY_RULE = /^\d{1,8}(\.\d{1,2})?$/;

/** "500.5" -> 50050n. Money is handled as whole centavos in a bigint, never as a float. */
export function toCentavos(amount: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount.trim());
  if (!match) throw new Error(`Not a money amount: "${amount}"`);
  const whole = match[1]!;
  const fraction = (match[2] ?? '').padEnd(2, '0');
  return BigInt(whole) * 100n + BigInt(fraction);
}

/** 50050n -> "500.50" */
export function fromCentavos(centavos: bigint): string {
  const whole = centavos / 100n;
  const fraction = (centavos % 100n).toString().padStart(2, '0');
  return `${whole}.${fraction}`;
}

const HOUR_MS = 3_600_000;
const UNIT_MS: Record<RateUnit, number> = {
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
  month: 30 * 24 * HOUR_MS,
};

/** How many rate units a period covers, rounding a started unit up. 0 for an empty or reversed period. */
export function billableUnits(start: Date, end: Date, unit: RateUnit): number {
  const ms = end.getTime() - start.getTime();
  return ms > 0 ? Math.ceil(ms / UNIT_MS[unit]) : 0;
}

/**
 * The estimate shown before a request: rate times started units. An estimate only, since Renta
 * never charges or collects payment (PRD business rule 10).
 */
export function estimateTotal(rate: string, units: number): string {
  return fromCentavos(toCentavos(rate) * BigInt(units));
}
