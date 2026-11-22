/** Mirrors backend/src/modules/users/dto/update-profile.dto.ts. */
export const PHONE_RULE = /^\+?[\d\s()-]{7,20}$/;

export function validateDetails(input: { fullName: string; phone: string }): { fullName?: string; phone?: string } {
  const errors: { fullName?: string; phone?: string } = {};
  const name = input.fullName.trim();
  if (name.length < 2) errors.fullName = 'Enter your name.';
  else if (name.length > 150) errors.fullName = 'Keep your name under 150 characters.';
  const phone = input.phone.trim();
  if (phone && !PHONE_RULE.test(phone)) errors.phone = 'Enter a phone number, such as +63 917 123 4567.';
  return errors;
}
