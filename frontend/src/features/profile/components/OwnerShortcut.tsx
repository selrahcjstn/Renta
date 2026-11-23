import { ArrowRight, LayoutDashboard, Store } from 'lucide-react';
import { Link } from 'react-router';
import type { SessionUser } from '../../../shared/api/types';
import { paths } from '../../../shared/routing/paths';
import { useMyShop } from '../../owner/api/shop-api';

/**
 * People with a shop get a shortcut to their dashboard; everyone else is invited to open one.
 * Owners always have a shop; an admin may or may not, so for admins it is looked up.
 */
export function OwnerShortcut({ role }: { role: SessionUser['role'] }) {
  const myShop = useMyShop(role === 'admin');
  const owner = role === 'owner' || (role === 'admin' && !!myShop.data);
  return (
    <Link
      to={owner ? paths.owner : paths.openShop}
      className="clay-panel group flex items-center gap-4 rounded-xl p-4 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <span className="clay-button grid size-12 shrink-0 place-items-center rounded-lg">
        {owner ? <LayoutDashboard className="size-5" aria-hidden /> : <Store className="size-5" aria-hidden />}
      </span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">{owner ? 'Manage your shop' : 'Rent out things you own'}</span>
        <span className="text-caption text-ink-soft">{owner ? 'Listings, shop details and visibility.' : 'Open your shop in a few minutes. It is free.'}</span>
      </span>
      <ArrowRight className="size-5 text-ink-soft transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
