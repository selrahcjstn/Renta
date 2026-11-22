import { STEPS, emptyShopForm, formToInput, validateShop } from './shop-form';

const filled = {
  ...emptyShopForm('ana@example.com'),
  name: '  Ana Rentals ',
  addressLine: '123 Rizal St.',
  city: 'Malolos',
  barangay: ' ',
  latitude: 14.84331234567,
};

describe('shop form', () => {
  it('is valid once the name, street and city are filled', () => {
    expect(validateShop(filled)).toEqual({});
  });

  it('checks only the fields of the current step', () => {
    const errors = validateShop(emptyShopForm(), STEPS[0].fields);
    expect(Object.keys(errors)).toEqual(['name']);
  });

  it('accepts empty optional fields but checks them when filled', () => {
    expect(validateShop({ ...filled, contactEmail: '' })).toEqual({});
    expect(validateShop({ ...filled, contactEmail: 'ana@', contactPhone: 'call me' })).toEqual({
      contactEmail: expect.any(String),
      contactPhone: expect.any(String),
    });
  });

  it('trims text, turns empty optional text into null and keeps 6 decimals of coordinates', () => {
    expect(formToInput(filled)).toMatchObject({
      name: 'Ana Rentals',
      description: null,
      contactEmail: 'ana@example.com',
      location: { addressLine: '123 Rizal St.', city: 'Malolos', barangay: null, latitude: 14.843312 },
    });
  });
});
