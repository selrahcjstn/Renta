import { CalendarDays, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { formatDate, formatPeso } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { displayStatus, type RentalRequest } from '../api/requests-api';

/** One request in a list. Renters see the shop; owners see who is asking. */
export function RequestCard({ request }: { request: RentalRequest }) {
  const who = request.role === 'owner' ? `From ${request.renter.fullName}` : request.shop.name;
  return (
    <Link to={paths.rental(request.id)} className="surface-card group flex items-center gap-3 p-3 transition-shadow hover:shadow-floating">
      <ItemThumb categorySlug={request.item.categorySlug} photoUrl={request.item.coverUrl} className="size-18 shrink-0 rounded-md" />
      <span className="min-w-0 flex-1">
        <StatusChip status={displayStatus(request)} />
        <span className="mt-1 block truncate font-semibold">{request.item.name}</span>
        <span className="tabular flex flex-wrap items-center gap-x-3 text-caption text-ink-soft">
          <span className="truncate">{who}</span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden />
            {formatDate(request.startsAt)} – {formatDate(request.endsAt)}
          </span>
          <span>Est. {formatPeso(request.estimate.total)}</span>
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
