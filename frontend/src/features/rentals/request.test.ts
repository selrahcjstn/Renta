import { MESSAGE_MAX, requestEstimate, validateRequest } from './request';

const now = new Date('2026-11-21T08:00:00');

describe('validateRequest', () => {
  it('accepts a future period with a short message', () => {
    expect(
      validateRequest({ start: '2026-11-22T10:00', end: '2026-11-24T10:00', message: 'Hi!' }, now),
    ).toEqual({});
  });

  it('asks for both dates', () => {
    expect(validateRequest({ start: '', end: '', message: '' }, now)).toEqual({
      start: expect.any(String),
      end: expect.any(String),
    });
  });

  it('rejects a pickup in the past and a return before pickup', () => {
    const errors = validateRequest({ start: '2026-11-20T10:00', end: '2026-11-19T10:00', message: '' }, now);
    expect(errors.start).toMatch(/future/);
    expect(errors.end).toMatch(/after pickup/);
  });

  it('limits the message length', () => {
    const errors = validateRequest(
      { start: '2026-11-22T10:00', end: '2026-11-23T10:00', message: 'x'.repeat(MESSAGE_MAX + 1) },
      now,
    );
    expect(errors.message).toBeDefined();
  });
});

describe('requestEstimate', () => {
  it('rounds a started day up and multiplies exactly', () => {
    expect(
      requestEstimate({ start: '2026-11-22T10:00', end: '2026-11-24T11:00', message: '' }, '500.00', 'day'),
    ).toEqual({ units: 3, total: '1500.00' });
  });

  it('is null until the period is valid', () => {
    expect(requestEstimate({ start: '2026-11-22T10:00', end: '', message: '' }, '500.00', 'day')).toBeNull();
    expect(
      requestEstimate({ start: '2026-11-22T10:00', end: '2026-11-22T09:00', message: '' }, '500.00', 'day'),
    ).toBeNull();
  });
});
