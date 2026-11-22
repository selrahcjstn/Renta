import { redirectTarget } from './routes/redirect';
import { passwordStrength, validateSignIn, validateSignUp } from './validation';

describe('validateSignUp', () => {
  const valid = { fullName: 'Ana Reyes', email: 'ana@example.com', password: 'rentals2026' };

  it('accepts a name, an email and a password with a letter and a number', () => {
    expect(validateSignUp(valid)).toEqual({});
  });

  it.each(['short1', 'onlyletters', '12345678'])('rejects the password "%s" like the server does', (password) => {
    expect(validateSignUp({ ...valid, password }).password).toBeDefined();
  });

  it('needs a name and a real email', () => {
    expect(validateSignUp({ ...valid, fullName: ' A ', email: 'ana@' })).toEqual({
      fullName: expect.any(String),
      email: expect.any(String),
    });
  });
});

describe('validateSignIn', () => {
  it('only checks that both fields are filled sensibly', () => {
    expect(validateSignIn({ email: 'ana@example.com', password: 'x' })).toEqual({});
    expect(Object.keys(validateSignIn({ email: '', password: '' }))).toEqual(['email', 'password']);
  });
});

describe('passwordStrength', () => {
  it('grows with length, mixed letters and numbers, and symbols', () => {
    expect(passwordStrength('abc')).toBe(0);
    expect(passwordStrength('abcdefgh')).toBe(1);
    expect(passwordStrength('rentals2026')).toBe(2);
    expect(passwordStrength('rentals-2026')).toBe(3);
  });
});

describe('redirectTarget', () => {
  it('returns to the page the user asked for', () => {
    expect(redirectTarget({ from: '/app/rentals/r-1042' })).toBe('/app/rentals/r-1042');
  });

  it('never redirects outside the app or back to the auth pages', () => {
    expect(redirectTarget({ from: '//evil.example.com' })).toBe('/app');
    expect(redirectTarget({ from: 'https://evil.example.com' })).toBe('/app');
    expect(redirectTarget({ from: '/signin' })).toBe('/app');
    expect(redirectTarget(null)).toBe('/app');
  });
});
