import { MANUAL_PLACES } from '../../shared/location/LocationProvider';
import type { MyShop, ShopInput } from './api/shop-api';

/** Mirrors backend/src/modules/shops/dto/shop.dto.ts. The server repeats every check. */
const PHONE_RULE = /^\+?[\d\s()-]{7,20}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ShopForm {
  name: string;
  providerType: 'individual' | 'business';
  description: string;
  contactEmail: string;
  contactPhone: string;
  operatingHours: string;
  addressLine: string;
  barangay: string;
  city: string;
  province: string;
  latitude: number;
  longitude: number;
}

export type ShopField = keyof ShopForm;
export type ShopErrors = Partial<Record<ShopField, string>>;

/** The steps of "Open your shop", and which fields each one checks. */
export const STEPS = [
  { id: 'about', title: 'About your shop', fields: ['name', 'providerType', 'description'] },
  { id: 'contact', title: 'Contact and hours', fields: ['contactEmail', 'contactPhone', 'operatingHours'] },
  { id: 'location', title: 'Location', fields: ['addressLine', 'barangay', 'city', 'province', 'latitude', 'longitude'] },
  { id: 'review', title: 'Review', fields: [] },
] as const satisfies readonly { id: string; title: string; fields: readonly ShopField[] }[];

export function emptyShopForm(email = ''): ShopForm {
  const start = MANUAL_PLACES[0]!;
  return {
    name: '',
    providerType: 'individual',
    description: '',
    contactEmail: email,
    contactPhone: '',
    operatingHours: '',
    addressLine: '',
    barangay: '',
    city: '',
    province: '',
    latitude: start.lat,
    longitude: start.lng,
  };
}

export function shopToForm(shop: MyShop): ShopForm {
  const base = emptyShopForm();
  return {
    name: shop.name,
    providerType: shop.providerType,
    description: shop.description ?? '',
    contactEmail: shop.contactEmail ?? '',
    contactPhone: shop.contactPhone ?? '',
    operatingHours: shop.operatingHours ?? '',
    addressLine: shop.location?.addressLine ?? '',
    barangay: shop.location?.barangay ?? '',
    city: shop.location?.city ?? '',
    province: shop.location?.province ?? '',
    latitude: shop.location?.latitude ?? base.latitude,
    longitude: shop.location?.longitude ?? base.longitude,
  };
}

const orNull = (value: string) => value.trim() || null;
const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

export function formToInput(form: ShopForm): ShopInput {
  return {
    name: form.name.trim(),
    providerType: form.providerType,
    description: orNull(form.description),
    contactEmail: orNull(form.contactEmail),
    contactPhone: orNull(form.contactPhone),
    operatingHours: orNull(form.operatingHours),
    location: {
      addressLine: form.addressLine.trim(),
      barangay: orNull(form.barangay),
      city: form.city.trim(),
      province: orNull(form.province),
      latitude: round6(form.latitude),
      longitude: round6(form.longitude),
    },
  };
}

/** Field errors, optionally only for some fields (one step of the wizard). */
export function validateShop(form: ShopForm, only?: readonly ShopField[]): ShopErrors {
  const errors: ShopErrors = {};
  const name = form.name.trim();
  if (name.length < 2) errors.name = 'Give your shop a name.';
  else if (name.length > 150) errors.name = 'Keep the name under 150 characters.';
  if (form.description.trim().length > 2000) errors.description = 'Keep the description under 2,000 characters.';
  if (form.contactEmail.trim() && !EMAIL_RULE.test(form.contactEmail.trim())) errors.contactEmail = 'Enter a valid email, or leave it empty.';
  if (form.contactPhone.trim() && !PHONE_RULE.test(form.contactPhone.trim())) errors.contactPhone = 'Enter a phone number, such as +63 917 123 4567.';
  if (form.operatingHours.trim().length > 300) errors.operatingHours = 'Keep the hours under 300 characters.';
  if (form.addressLine.trim().length < 3) errors.addressLine = 'Enter the street or building.';
  if (form.city.trim().length < 2) errors.city = 'Enter the city or municipality.';
  if (!Number.isFinite(form.latitude) || Math.abs(form.latitude) > 90) errors.latitude = 'Place the pin on the map.';
  if (!Number.isFinite(form.longitude) || Math.abs(form.longitude) > 180) errors.longitude = 'Place the pin on the map.';
  if (!only) return errors;
  return Object.fromEntries(Object.entries(errors).filter(([field]) => only.includes(field as ShopField)));
}
