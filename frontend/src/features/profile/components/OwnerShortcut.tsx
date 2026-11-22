import { Store } from 'lucide-react';
import type { SessionUser } from '../../../shared/api/types';

/** Invites renters to open a shop. Becomes a real link when the shop module lands. */
export function OwnerShortcut({ role }: { role: SessionUser['role'] }) {
  if (role !== 'renter') return null;
  return (
    <section className="clay-panel flex items-center gap-4 rounded-xl p-4" aria-label="Open your shop">
      <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-white text-primary shadow-card">
        <Store className="size-5" aria-hidden />
      </span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">Rent out things you own</span>
        <span className="text-caption text-ink-soft">Opening your own shop is coming next.</span>
      </span>
      <span className="rounded-full bg-white px-2.5 py-0.5 text-micro font-semibold text-ink-muted">Soon</span>
    </section>
  );
}
