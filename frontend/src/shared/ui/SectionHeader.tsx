import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

export function SectionHeader({ id, title, action }: { id: string; title: string; action?: { to: string; label: string } }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 id={id} className="text-h4 font-semibold tracking-tight">
        {title}
      </h2>
      {action && (
        <Link to={action.to} className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary-dark hover:underline">
          {action.label}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
