import { MONEY_RULE } from '../../shared/lib/money';
import type { RateUnit } from '../../shared/types';
import type { AgreementProposal, AgreementVersion } from './api/requests-api';
import { toLocalInput } from './request';

export const NOTE_MAX = 1000;
export const TERMS_MAX = 2000;
export const NOTES = ['meetingArrangement', 'returnArrangement', 'depositTerms', 'conditionNotes', 'terms'] as const;
export type NoteField = (typeof NOTES)[number];

export interface AgreementForm extends Record<NoteField, string> {
  start: string;
  end: string;
  rate: string;
  unit: RateUnit;
}

export type AgreementErrors = Partial<Record<keyof AgreementForm, string>>;

/** The current version, as an editable form (dates in the viewer's own timezone). */
export function agreementToForm(v: AgreementVersion): AgreementForm {
  return {
    start: toLocalInput(new Date(v.startsAt)),
    end: toLocalInput(new Date(v.endsAt)),
    rate: v.rentalRate.replace(/\.00$/, ''),
    unit: v.rateUnit,
    meetingArrangement: v.meetingArrangement ?? '',
    returnArrangement: v.returnArrangement ?? '',
    depositTerms: v.depositTerms ?? '',
    conditionNotes: v.conditionNotes ?? '',
    terms: v.terms ?? '',
  };
}

/** What the API receives: exact instants, the rate as text, empty notes as null. */
export function formToProposal(form: AgreementForm): AgreementProposal {
  const note = (field: NoteField) => form[field].trim() || null;
  return {
    startsAt: new Date(form.start).toISOString(),
    endsAt: new Date(form.end).toISOString(),
    rentalRate: form.rate.trim(),
    rateUnit: form.unit,
    meetingArrangement: note('meetingArrangement'),
    returnArrangement: note('returnArrangement'),
    depositTerms: note('depositTerms'),
    conditionNotes: note('conditionNotes'),
    terms: note('terms'),
  };
}

/** Client-side checks; the server repeats them and also checks the dates are free. */
export function validateAgreement(form: AgreementForm, now = new Date()): AgreementErrors {
  const errors: AgreementErrors = {};
  const start = form.start ? new Date(form.start) : null;
  const end = form.end ? new Date(form.end) : null;
  if (!start || Number.isNaN(start.getTime())) errors.start = 'Choose the pickup time.';
  else if (start.getTime() < now.getTime() - 60_000) errors.start = 'Pickup must be in the future.';
  if (!end || Number.isNaN(end.getTime())) errors.end = 'Choose the return time.';
  else if (start && end.getTime() <= start.getTime()) errors.end = 'Return must be after pickup.';
  const rate = form.rate.trim();
  if (!MONEY_RULE.test(rate) || !/[1-9]/.test(rate)) errors.rate = 'Enter a rate such as 500 or 499.50.';
  for (const field of NOTES) {
    const max = field === 'terms' ? TERMS_MAX : NOTE_MAX;
    if (form[field].length > max) errors[field] = `Keep this under ${max} characters.`;
  }
  return errors;
}
