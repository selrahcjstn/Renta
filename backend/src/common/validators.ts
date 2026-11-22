import { ValidationOptions, registerDecorator } from 'class-validator';
import { Decimal, MAX_AMOUNT, MONEY_PATTERN } from './money.js';

/**
 * A money amount sent as a decimal string with at most 2 decimals, between 0 and the maximum.
 * JSON numbers are rejected on purpose: money never passes through a float.
 */
export function IsMoneyString(options: { allowZero: boolean }, validationOptions?: ValidationOptions) {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isMoneyString',
      target: target.constructor,
      propertyName,
      options: {
        message: `${propertyName} must be a decimal string with at most 2 decimals, ${
          options.allowZero ? 'zero or more' : 'greater than 0'
        } and at most ${MAX_AMOUNT}`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string' || !MONEY_PATTERN.test(value)) return false;
          const amount = new Decimal(value);
          return (options.allowZero ? amount.gte(0) : amount.gt(0)) && amount.lte(MAX_AMOUNT);
        },
      },
    });
}

/** Trims strings before validation; other values pass through for the validators to reject. */
export const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Optional text: trimmed, and an empty string means "remove it" (null). */
export const trimOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);
