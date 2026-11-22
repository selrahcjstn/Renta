import { Building2, UserRound } from 'lucide-react';
import { cx } from '../../../shared/lib/cx';
import type { Place } from '../../../shared/map/geocoding';
import { TextArea } from '../../../shared/ui/TextArea';
import { TextField } from '../../../shared/ui/TextField';
import type { ShopErrors, ShopField, ShopForm } from '../shop-form';
import { PinPicker } from './PinPicker';

interface FieldsProps {
  form: ShopForm;
  errors: ShopErrors;
  set: <K extends ShopField>(field: K, value: ShopForm[K]) => void;
}

const TYPES = [
  { value: 'individual', title: 'Individual owner', text: 'You rent out things you own.', icon: UserRound },
  { value: 'business', title: 'Rental business', text: 'A shop or registered business.', icon: Building2 },
] as const;

export function AboutFields({ form, errors, set }: FieldsProps) {
  return (
    <div className="flex flex-col gap-5">
      <TextField label="Shop name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="e.g. Ana's Camera Rentals" maxLength={150} />
      <fieldset>
        <legend className="mb-2 text-label font-semibold text-ink">Who is renting out?</legend>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
          {TYPES.map(({ value, title, text, icon: Icon }) => {
            const selected = form.providerType === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => set('providerType', value)}
                className={cx(
                  'flex items-start gap-3 rounded-xl border p-4 text-left transition-all duration-200',
                  selected ? 'clay-panel border-primary/30' : 'border-line bg-surface hover:border-[#e2dce8]',
                )}
              >
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-lg', selected ? 'clay-button' : 'bg-canvas text-ink-soft')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="text-caption text-ink-soft">{text}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <TextArea
        label="Description (optional)"
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        error={errors.description}
        maxChars={2000}
        placeholder="What do you rent out? Anything renters should know?"
      />
    </div>
  );
}

export function ContactFields({ form, errors, set }: FieldsProps) {
  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-md bg-canvas px-4 py-3 text-body text-ink-soft">
        These details appear on your public shop page. Leave a field empty to keep it private; renters can always message you in Renta.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Contact email (optional)" type="email" inputMode="email" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} error={errors.contactEmail} />
        <TextField label="Contact phone (optional)" type="tel" inputMode="tel" placeholder="+63 917 123 4567" value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} error={errors.contactPhone} />
      </div>
      <TextField
        label="Opening hours (optional)"
        value={form.operatingHours}
        onChange={(e) => set('operatingHours', e.target.value)}
        error={errors.operatingHours}
        placeholder="Mon–Sat, 9:00 AM – 7:00 PM"
        maxLength={300}
      />
    </div>
  );
}

export function LocationFields({ form, errors, set }: FieldsProps) {
  // Fill only empty address fields from a searched or dropped pin, never overwrite what the owner typed.
  const fillFrom = (place: Place) => {
    if (!form.barangay && place.barangay) set('barangay', place.barangay);
    if (!form.city && place.city) set('city', place.city);
    if (!form.province && place.province) set('province', place.province);
  };
  return (
    <div className="flex flex-col gap-5">
      <PinPicker
        value={{ latitude: form.latitude, longitude: form.longitude }}
        onChange={(point) => {
          set('latitude', point.latitude);
          set('longitude', point.longitude);
        }}
        onPlace={fillFrom}
      />
      {(errors.latitude || errors.longitude) && <p className="text-caption font-medium text-danger-ink">{errors.latitude ?? errors.longitude}</p>}
      <TextField label="Street or building" value={form.addressLine} onChange={(e) => set('addressLine', e.target.value)} error={errors.addressLine} hint="Only you see this. Renters get it from you when you arrange a pickup." />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Barangay (optional)" value={form.barangay} onChange={(e) => set('barangay', e.target.value)} error={errors.barangay} />
        <TextField label="City or municipality" value={form.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
        <TextField label="Province (optional)" value={form.province} onChange={(e) => set('province', e.target.value)} error={errors.province} />
      </div>
    </div>
  );
}
