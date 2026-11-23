import { cx } from '../../../shared/lib/cx';
import { passwordStrength } from '../validation';

const STRENGTH = [
  { label: 'Too short', tone: 'bg-line' },
  { label: 'Okay', tone: 'bg-warning' },
  { label: 'Good', tone: 'bg-success' },
  { label: 'Strong', tone: 'bg-success' },
];

/** A three-step meter under a new-password field; hidden while the field is empty. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = passwordStrength(password);
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1.5" aria-hidden>
        {[1, 2, 3].map((step) => (
          <span key={step} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', strength >= step ? STRENGTH[strength]!.tone : 'bg-line')} />
        ))}
      </div>
      <span className="w-16 text-right text-caption font-semibold text-ink-soft">{STRENGTH[strength]!.label}</span>
    </div>
  );
}
