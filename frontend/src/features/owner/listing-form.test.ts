import { emptyListing, formToListingInput, listingToForm, validateListing } from './listing-form';
import type { Listing } from './api/items-api';

const valid = {
  ...emptyListing(),
  name: ' Canon EOS 250D ',
  description: 'Light DSLR with two batteries.',
  categoryId: 'cat-1',
  rentalRate: '500',
  conditions: [' Valid ID ', ''],
};

describe('listing form', () => {
  it('is valid with a name, description, category and rate', () => {
    expect(validateListing(valid)).toEqual({});
  });

  it.each(['0', '0.00', '-5', '12.345', 'abc', '1e3', '123456789'])('rejects the rate "%s"', (rentalRate) => {
    expect(validateListing({ ...valid, rentalRate }).rentalRate).toBeDefined();
  });

  it('allows a zero deposit but not a malformed one', () => {
    expect(validateListing({ ...valid, depositAmount: '0' }).depositAmount).toBeUndefined();
    expect(validateListing({ ...valid, depositAmount: '3,000' }).depositAmount).toBeDefined();
  });

  it('sends trimmed text, money as strings, and drops empty conditions', () => {
    expect(formToListingInput(valid)).toEqual({
      name: 'Canon EOS 250D',
      description: 'Light DSLR with two batteries.',
      categoryId: 'cat-1',
      rentalRate: '500',
      rateUnit: 'day',
      depositAmount: null,
      depositTerms: null,
      conditions: ['Valid ID'],
    });
  });

  it('shows "500.00" as "500" for editing but keeps real centavos', () => {
    const listing = { name: 'x', description: 'y', category: { id: 'c' }, rentalRate: '500.00', rateUnit: 'day', depositAmount: '450.75', depositTerms: null, conditions: [] } as unknown as Listing;
    expect(listingToForm(listing)).toMatchObject({ rentalRate: '500', depositAmount: '450.75' });
  });
});
