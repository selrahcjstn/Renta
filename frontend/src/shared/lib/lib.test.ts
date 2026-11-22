import { formatDate, formatDistance, formatPeso, formatRate, formatTime, formatWhen } from './format';
import { distanceKm } from './geo';
import { billableUnits, estimateTotal, fromCentavos, toCentavos } from './money';

describe('money', () => {
  it('converts decimal strings to centavos and back without floats', () => {
    expect(toCentavos('500')).toBe(50000n);
    expect(toCentavos('500.5')).toBe(50050n);
    expect(toCentavos('0.07')).toBe(7n);
    expect(fromCentavos(50050n)).toBe('500.50');
    expect(fromCentavos(7n)).toBe('0.07');
  });

  it('rejects anything that is not a money amount', () => {
    expect(() => toCentavos('1e3')).toThrow();
    expect(() => toCentavos('-5')).toThrow();
    expect(() => toCentavos('1.234')).toThrow();
  });

  it('multiplies exactly where floats would drift', () => {
    expect(estimateTotal('0.10', 3)).toBe('0.30');
    expect(estimateTotal('1299.99', 7)).toBe('9099.93');
  });

  it('counts a started unit as a whole one', () => {
    const start = new Date('2026-11-22T09:00:00Z');
    expect(billableUnits(start, new Date('2026-11-24T09:00:00Z'), 'day')).toBe(2);
    expect(billableUnits(start, new Date('2026-11-24T10:00:00Z'), 'day')).toBe(3);
    expect(billableUnits(start, new Date('2026-11-22T11:30:00Z'), 'hour')).toBe(3);
    expect(billableUnits(start, start, 'day')).toBe(0);
  });
});

describe('format', () => {
  it("shows the time for today's messages and the date for older ones", () => {
    const now = new Date('2026-11-22T15:00:00');
    const today = new Date('2026-11-22T09:30:00').toISOString();
    const earlier = new Date('2026-11-20T09:30:00').toISOString();
    expect(formatWhen(today, now)).toBe(formatTime(today));
    expect(formatWhen(earlier, now)).toBe(formatDate(earlier));
  });

  it('formats pesos from decimal strings', () => {
    expect(formatPeso('33500.00')).toBe('₱33,500.00');
  });

  it('always shows the rate unit, dropping zero centavos', () => {
    expect(formatRate('500.00', 'day')).toBe('₱500 / day');
    expect(formatRate('1250.50', 'week')).toBe('₱1,250.50 / week');
  });

  it('labels distances as approximate', () => {
    expect(formatDistance(0.83)).toBe('~850 m');
    expect(formatDistance(0.01)).toBe('~50 m');
    expect(formatDistance(2.44)).toBe('~2.4 km');
    expect(formatDistance(18.4)).toBe('~18 km');
  });
});

describe('distanceKm', () => {
  it('is zero for the same point', () => {
    const p = { lat: 14.84, lng: 120.81 };
    expect(distanceKm(p, p)).toBe(0);
  });

  it('matches the known Malolos to Manila distance', () => {
    const km = distanceKm(
      { lat: 14.8433, lng: 120.8114 },
      { lat: 14.5995, lng: 120.9842 },
    );
    expect(km).toBeGreaterThan(32);
    expect(km).toBeLessThan(34);
  });
});
