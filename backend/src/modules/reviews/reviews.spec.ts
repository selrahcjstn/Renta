import { summarize } from './ratings.js';
import { shortName } from './reviews.service.js';

describe('reviews', () => {
  it('averages ratings to one decimal, half up, and has none without reviews', () => {
    expect(summarize([])).toBeNull();
    expect(summarize([5, 4])).toEqual({ average: '4.5', count: 2 });
    expect(summarize([5, 5, 4])).toEqual({ average: '4.7', count: 3 });
    expect(summarize([4, 4, 5, 5, 5, 5, 5, 5])).toEqual({ average: '4.8', count: 8 }); // 4.75 rounds up
  });

  it('shows a first name and last initial only', () => {
    expect(shortName('Ana Reyes')).toBe('Ana R.');
    expect(shortName('Rafael dela Cruz')).toBe('Rafael C.');
    expect(shortName('Cher')).toBe('Cher');
    expect(shortName('  ')).toBe('A renter');
  });
});
