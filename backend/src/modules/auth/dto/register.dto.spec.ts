import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { RegisterDto } from './register.dto.js';

const errorsFor = (body: Record<string, unknown>) =>
  validateSync(plainToInstance(RegisterDto, body)).map((e) => e.property);

const valid = { fullName: 'Juan Dela Cruz', email: 'juan@example.com', password: 'rentals2026' };

describe('RegisterDto', () => {
  it('accepts a name, an email and a password with a letter and a number', () => {
    expect(errorsFor(valid)).toEqual([]);
  });

  it.each(['short1', 'onlyletters', '12345678', 'a1'.repeat(37)])('rejects the password "%s"', (password) => {
    expect(errorsFor({ ...valid, password })).toContain('password');
  });

  it('trims the name and needs at least two characters', () => {
    expect(errorsFor({ ...valid, fullName: '   J  ' })).toContain('fullName');
    expect(plainToInstance(RegisterDto, { ...valid, fullName: '  Ana  ' }).fullName).toBe('Ana');
  });

  it('needs a real email address', () => {
    expect(errorsFor({ ...valid, email: 'juan@' })).toContain('email');
  });
});
