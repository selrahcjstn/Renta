import { HandCoins } from 'lucide-react';
import { cx } from '../lib/cx';

/** The payment boundary, stated wherever money appears (PRD 12, "Payment boundary"). */
export function PaymentNotice({ className, children }: { className?: string; children?: string }) {
  return (
    <p className={cx('flex items-start gap-3 rounded-md bg-lavender-light p-4 text-body text-ink', className)}>
      <HandCoins className="mt-0.5 size-5 shrink-0 text-agreement-ink" aria-hidden />
      <span>
        {children ??
          'Payment is arranged directly with the owner. Renta does not collect, hold or verify payments, and the amount shown is an estimate.'}
      </span>
    </p>
  );
}
