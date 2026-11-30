import { TextField } from '../../../shared/ui/TextField';
import type { FieldErrors } from '../validation';
import { PasswordStrength } from './PasswordStrength';

export interface NewPassword {
  password: string;
  confirm: string;
}

/** "New password" with its strength meter, and "Confirm new password". */
export function NewPasswordFields({ value, errors, onChange }: { value: NewPassword; errors: FieldErrors<keyof NewPassword>; onChange: (key: keyof NewPassword, value: string) => void }) {
  return (
    <>
      <div>
        <TextField
          label="New password"
          revealable
          autoComplete="new-password"
          value={value.password}
          onChange={(e) => onChange('password', e.target.value)}
          error={errors.password}
          hint="8 or more characters with a letter and a number."
        />
        <PasswordStrength password={value.password} />
      </div>
      <TextField label="Confirm new password" revealable autoComplete="new-password" value={value.confirm} onChange={(e) => onChange('confirm', e.target.value)} error={errors.confirm} />
    </>
  );
}
