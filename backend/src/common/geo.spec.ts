import { distanceKm } from './geo.js';

describe('distanceKm', () => {
  it('is zero for the same point', () => {
    expect(distanceKm({ lat: 14.84, lng: 120.81 }, { lat: 14.84, lng: 120.81 })).toBe(0);
  });

  it('matches the known Malolos to Manila distance', () => {
    const km = distanceKm({ lat: 14.8433, lng: 120.8114 }, { lat: 14.5995, lng: 120.9842 });
    expect(km).toBeGreaterThan(32);
    expect(km).toBeLessThan(34);
  });
});
