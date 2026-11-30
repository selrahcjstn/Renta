/** Mirrors backend/src/modules/auth/dto. The server repeats every check. */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateSignIn(input: { email: string; password: string }): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {};
  if (!EMAIL_RULE.test(input.email.trim())) errors.email = 'Enter the email you signed up with.';
  if (!input.password) errors.password = 'Enter your password.';
  return errors;
}

export function validateSignUp(input: { fullName: string; email: string; password: string }): FieldErrors<'fullName' | 'email' | 'password'> {
  const errors: FieldErrors<'fullName' | 'email' | 'password'> = {};
  const name = input.fullName.trim();
  if (name.length < 2) errors.fullName = 'Enter your name.';
  else if (name.length > 150) errors.fullName = 'Keep your name under 150 characters.';
  if (!EMAIL_RULE.test(input.email.trim())) errors.email = 'Enter a valid email address.';
  if (!PASSWORD_RULE.test(input.password)) errors.password = 'Use 8 or more characters with a letter and a number.';
  return errors;
}

export function validateEmail(email: string): string | undefined {
  return EMAIL_RULE.test(email.trim()) ? undefined : 'Enter a valid email address.';
}

/** An emailed 6-digit code (password reset, sign-in on a new browser). */
export function validateCode(code: string): string | undefined {
  return /^\d{6}$/.test(code) ? undefined : 'Enter the 6-digit code from the email.';
}

/** A new password and its confirmation, as on the reset page. */
export function validateNewPassword(input: { password: string; confirm: string }): FieldErrors<'password' | 'confirm'> {
  const errors: FieldErrors<'password' | 'confirm'> = {};
  if (!PASSWORD_RULE.test(input.password)) errors.password = 'Use 8 or more characters with a letter and a number.';
  else if (input.confirm !== input.password) errors.confirm = "The passwords don't match.";
  return errors;
}

/** 0–3 for the strength meter: length, letters + numbers, and a symbol or mixed case. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  if (password.length < 8) return 0;
  let score = 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password) && password.length >= 12)) score++;
  return score as 1 | 2 | 3;
}
