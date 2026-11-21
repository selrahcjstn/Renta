import { ButtonLink } from '../ui/Button';
import { EmptyState } from '../ui/States';
import { paths } from '../routing/paths';

export function NotFoundPage() {
  return (
    <div className="page grid min-h-[60dvh] place-items-center">
      <EmptyState
        pose="searching"
        headingLevel={1}
        title="We couldn't find that page."
        description="It may have moved, or the link is incomplete."
        action={<ButtonLink to={paths.home}>Back to home</ButtonLink>}
      />
    </div>
  );
}
