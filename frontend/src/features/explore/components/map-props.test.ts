import { fitInsets } from './map-props';

describe('fitInsets', () => {
  it('keeps the insets when the map has room', () => {
    expect(fitInsets({ top: 120, right: 64, bottom: 40, left: 24 }, 1200, 800)).toEqual({ top: 120, right: 64, bottom: 40, left: 24 });
  });

  it('shrinks them in a short window so 40% of the height stays free for pins', () => {
    const insets = fitInsets({ top: 260, right: 64, bottom: 120, left: 24 }, 800, 400);
    expect(insets.top + insets.bottom).toBeLessThanOrEqual(240);
    expect(insets.top).toBeGreaterThan(insets.bottom);
  });

  it('shrinks them in a narrow window too', () => {
    const insets = fitInsets({ top: 20, right: 300, bottom: 20, left: 300 }, 500, 800);
    expect(insets.left + insets.right).toBeLessThanOrEqual(300);
  });
});
