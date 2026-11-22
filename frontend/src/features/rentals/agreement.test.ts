import type { AgreementVersion } from './api/requests-api';
import { agreementToForm, formToProposal, validateAgreement } from './agreement';

const VERSION: AgreementVersion = {
  version: 2,
  startsAt: new Date('2026-12-24T10:00').toISOString(),
  endsAt: new Date('2026-12-26T10:00').toISOString(),
  rentalRate: '1200.00',
  rateUnit: 'day',
  units: 2,
  estimatedTotal: '2400.00',
  depositTerms: '₱5,000.00 refundable deposit',
  meetingArrangement: null,
  conditionNotes: 'Fly only in open areas',
  returnArrangement: null,
  terms: null,
  proposedBy: 'owner',
  renterAckAt: null,
  ownerAckAt: null,
  createdAt: '2026-11-22T08:00:00.000Z',
};

const NOW = new Date('2026-12-01T00:00');

describe('agreement form', () => {
  it('round-trips a version, sending empty notes as null', () => {
    const form = agreementToForm(VERSION);
    expect(form).toMatchObject({ start: '2026-12-24T10:00', rate: '1200', unit: 'day', meetingArrangement: '' });
    expect(formToProposal({ ...form, meetingArrangement: '  At the shop  ' })).toEqual({
      startsAt: VERSION.startsAt,
      endsAt: VERSION.endsAt,
      rentalRate: '1200',
      rateUnit: 'day',
      meetingArrangement: 'At the shop',
      returnArrangement: null,
      depositTerms: '₱5,000.00 refundable deposit',
      conditionNotes: 'Fly only in open areas',
      terms: null,
    });
  });

  it('checks dates, the rate and note lengths', () => {
    const form = agreementToForm(VERSION);
    expect(validateAgreement(form, NOW)).toEqual({});
    expect(validateAgreement({ ...form, end: form.start }, NOW).end).toMatch(/after pickup/);
    expect(validateAgreement({ ...form, start: '2026-11-01T10:00' }, NOW).start).toMatch(/future/);
    expect(validateAgreement({ ...form, rate: '0' }, NOW).rate).toBeDefined();
    expect(validateAgreement({ ...form, rate: '12.345' }, NOW).rate).toBeDefined();
    expect(validateAgreement({ ...form, terms: 'x'.repeat(2001) }, NOW).terms).toBeDefined();
    expect(validateAgreement({ ...form, meetingArrangement: 'x'.repeat(1001) }, NOW).meetingArrangement).toBeDefined();
  });
});
