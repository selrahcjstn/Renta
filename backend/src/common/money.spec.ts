import { formatPeso, toMoneyString } from './money.js';

describe('money', () => {
  it('keeps two decimals exactly', () => {
    expect(toMoneyString('0.1')).toBe('0.10');
    expect(toMoneyString('99999999.99')).toBe('99999999.99');
  });

  it('writes pesos with thousands separators', () => {
    expect(formatPeso('3000')).toBe('₱3,000.00');
    expect(formatPeso('1234567.5')).toBe('₱1,234,567.50');
    expect(formatPeso('80')).toBe('₱80.00');
  });
});
