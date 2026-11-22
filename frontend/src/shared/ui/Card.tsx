import type { ReactNode } from 'react';

/** A titled settings section: solid surface, or a soft red one for destructive actions. */
export function Card({ title, description, children, tone = 'default' }: { title: string; description?: string; children: ReactNode; tone?: 'default' | 'danger' }) {
  return (
    <section className={tone === 'danger' ? 'rounded-xl border border-danger/20 bg-danger-tint/50 p-5' : 'surface-card p-5'} aria-label={title}>
      <h2 className={tone === 'danger' ? 'text-h4 font-semibold text-danger-ink' : 'text-h4 font-semibold text-ink'}>{title}</h2>
      {description && <p className="mt-1 text-body text-ink-soft">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
