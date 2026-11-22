import { AlertCircle } from 'lucide-react';

/** A form-level error, announced to screen readers. */
export function FormAlert({ children }: { children: string }) {
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-md border border-danger/20 bg-danger-tint px-4 py-3 text-body text-danger-ink animate-rise">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
