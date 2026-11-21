import { STEPS, isClosed, stepIndex } from './timeline';

describe('rental timeline', () => {
  it('places every happy-path status on its own step, in order', () => {
    expect(STEPS.map((s) => stepIndex(s.status))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('folds in-between statuses onto the step they belong to', () => {
    expect(stepIndex('AGREEMENT_PENDING')).toBe(stepIndex('ACCEPTED'));
    expect(stepIndex('ONGOING')).toBe(stepIndex('ITEM_RELEASED'));
    expect(stepIndex('OVERDUE')).toBe(stepIndex('ITEM_RELEASED'));
  });

  it('knows which statuses end a rental', () => {
    expect(isClosed('COMPLETED')).toBe(true);
    expect(isClosed('CANCELLED')).toBe(true);
    expect(isClosed('ONGOING')).toBe(false);
  });
});
