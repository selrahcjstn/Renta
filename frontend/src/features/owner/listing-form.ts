import type { RateUnit } from '../../shared/types';
import type { Listing, ListingInput } from './api/items-api';

/** Mirrors backend MONEY_PATTERN: up to 8 digits and 2 decimals, as text. Money never becomes a float. */
export const MONEY_RULE = /^\d{1,8}(\.\d{1,2})?$/;
export const MAX_CONDITIONS = 10;
export const MAX_PHOTOS = 8;

export interface ListingForm {
  name: string;
  description: string;
  categoryId: string;
  rentalRate: string;
  rateUnit: RateUnit;
  depositAmount: string;
  depositTerms: string;
  conditions: string[];
}

export type ListingErrors = Partial<Record<keyof ListingForm, string>>;

export const RATE_UNITS: { value: RateUnit; label: string }[] = [
  { value: 'hour', label: 'per hour' },
  { value: 'day', label: 'per day' },
  { value: 'week', label: 'per week' },
  { value: 'month', label: 'per month' },
];

export const emptyListing = (): ListingForm => ({
  name: '',
  description: '',
  categoryId: '',
  rentalRate: '',
  rateUnit: 'day',
  depositAmount: '',
  depositTerms: '',
  conditions: [],
});

/** "500.00" -> "500" for editing; keeps real centavos ("450.75"). */
const editable = (amount: string | null) => (amount ? amount.replace(/\.00$/, '') : '');

export const listingToForm = (listing: Listing): ListingForm => ({
  name: listing.name,
  description: listing.description,
  categoryId: listing.category.id,
  rentalRate: editable(listing.rentalRate),
  rateUnit: listing.rateUnit,
  depositAmount: editable(listing.depositAmount),
  depositTerms: listing.depositTerms ?? '',
  conditions: listing.conditions,
});

export const formToListingInput = (form: ListingForm): ListingInput => ({
  name: form.name.trim(),
  description: form.description.trim(),
  categoryId: form.categoryId,
  rentalRate: form.rentalRate.trim(),
  rateUnit: form.rateUnit,
  depositAmount: form.depositAmount.trim() || null,
  depositTerms: form.depositTerms.trim() || null,
  conditions: form.conditions.map((c) => c.trim()).filter(Boolean),
});

const positive = (value: string) => MONEY_RULE.test(value) && /[1-9]/.test(value);

export function validateListing(form: ListingForm): ListingErrors {
  const errors: ListingErrors = {};
  const name = form.name.trim();
  if (name.length < 2) errors.name = 'Name the item.';
  else if (name.length > 150) errors.name = 'Keep the name under 150 characters.';
  const description = form.description.trim();
  if (description.length < 10) errors.description = 'Describe the item in at least 10 characters.';
  else if (description.length > 5000) errors.description = 'Keep the description under 5,000 characters.';
  if (!form.categoryId) errors.categoryId = 'Choose a category.';
  const rate = form.rentalRate.trim();
  if (!positive(rate)) errors.rentalRate = 'Enter a rate above ₱0, such as 500 or 499.50.';
  const deposit = form.depositAmount.trim();
  if (deposit && !MONEY_RULE.test(deposit)) errors.depositAmount = 'Enter an amount such as 3000, or leave it empty.';
  if (form.depositTerms.trim().length > 1000) errors.depositTerms = 'Keep the terms under 1,000 characters.';
  if (form.conditions.filter((c) => c.trim()).length > MAX_CONDITIONS) errors.conditions = `Up to ${MAX_CONDITIONS} conditions.`;
  else if (form.conditions.some((c) => c.trim().length > 200)) errors.conditions = 'Keep each condition under 200 characters.';
  return errors;
}
