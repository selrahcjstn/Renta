import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { paths } from '../../../shared/routing/paths';

/** Admins reach the dashboard from their profile, also on phones. */
export function AdminShortcut() {
  return (
    <Link to={paths.admin} className="clay-panel group flex items-center gap-4 rounded-xl p-4 transition-transform duration-200 hover:-translate-y-0.5">
      <span className="clay-button grid size-12 shrink-0 place-items-center rounded-lg">
        <ShieldCheck className="size-5" aria-hidden />
      </span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">Admin dashboard</span>
        <span className="text-caption text-ink-soft">Reports, accounts, shops and listings.</span>
      </span>
      <ArrowRight className="size-5 text-ink-soft transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
