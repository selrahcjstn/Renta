import { billableUnits, estimate, overlaps } from './rental.js';

const at = (iso: string) => new Date(iso);

describe('rental estimate', () => {
  it('counts started units', () => {
    expect(billableUnits(at('2026-12-01T10:00:00Z'), at('2026-12-02T10:00:00Z'), 'day')).toBe(1);
    expect(billableUnits(at('2026-12-01T10:00:00Z'), at('2026-12-02T10:01:00Z'), 'day')).toBe(2);
    expect(billableUnits(at('2026-12-01T10:00:00Z'), at('2026-12-01T09:00:00Z'), 'hour')).toBe(0);
  });

  it('multiplies the exact rate without float error', () => {
    expect(estimate('120.10', 'hour', at('2026-12-01T10:00:00Z'), at('2026-12-01T13:00:00Z'))).toEqual({ units: 3, total: '360.30' });
    expect(estimate('0.10', 'day', at('2026-12-01T00:00:00Z'), at('2026-12-04T00:00:00Z'))).toEqual({ units: 3, total: '0.30' });
  });

  it('treats touching periods as free and shared moments as overlapping', () => {
    const a = { startsAt: at('2026-12-01T10:00:00Z'), endsAt: at('2026-12-02T10:00:00Z') };
    expect(overlaps(a, { startsAt: at('2026-12-02T10:00:00Z'), endsAt: at('2026-12-03T10:00:00Z') })).toBe(false);
    expect(overlaps(a, { startsAt: at('2026-12-02T09:59:00Z'), endsAt: at('2026-12-03T10:00:00Z') })).toBe(true);
    expect(overlaps(a, { startsAt: at('2026-11-30T10:00:00Z'), endsAt: at('2026-12-05T10:00:00Z') })).toBe(true);
  });
});
