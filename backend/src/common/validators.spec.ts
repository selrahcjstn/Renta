import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { IsMoneyString } from './validators.js';

class Rate {
  @IsMoneyString({ allowZero: false }) rate: unknown;
}
class Deposit {
  @IsMoneyString({ allowZero: true }) deposit: unknown;
}

const ok = (Cls: new () => object, body: object) => validateSync(plainToInstance(Cls, body)).length === 0;

describe('IsMoneyString', () => {
  it('accepts decimal strings with up to 2 decimals', () => {
    expect(ok(Rate, { rate: '500' })).toBe(true);
    expect(ok(Rate, { rate: '500.5' })).toBe(true);
    expect(ok(Rate, { rate: '0.01' })).toBe(true);
    expect(ok(Rate, { rate: '99999999.99' })).toBe(true);
  });

  it('rejects numbers, extra decimals, negatives, zero rates and amounts that are too large', () => {
    for (const rate of [500, '500.123', '-5', '0', '100000000', '1e3', ' 5']) {
      expect(ok(Rate, { rate })).toBe(false);
    }
  });

  it('allows zero when asked to', () => {
    expect(ok(Deposit, { deposit: '0' })).toBe(true);
    expect(ok(Deposit, { deposit: '-1' })).toBe(false);
  });
});
