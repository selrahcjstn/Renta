import { RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { PipMascot, type PipPose } from '../brand/PipMascot';
import { cx } from '../lib/cx';
import { Button } from './Button';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton rounded-md', className)} />;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  pose?: PipPose;
  action?: ReactNode;
  className?: string;
  /** h1 when the state is the whole page (not found), h2 inside a page. */
  headingLevel?: 1 | 2;
}

/** Pip on a soft clay stage, a readable message and a helpful next step (design.md section 13). */
export function EmptyState({
  title,
  description,
  pose = 'empty',
  action,
  className,
  headingLevel = 2,
}: EmptyStateProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div
      className={cx(
        'flex flex-col items-center px-6 py-10 text-center animate-rise',
        className,
      )}
    >
      <div className="clay-panel mb-5 grid size-36 place-items-center rounded-full">
        <PipMascot pose={pose} className="w-28" />
      </div>
      <Heading className="text-h4 font-semibold text-ink">{title}</Heading>
      {description && (
        <p className="mt-1.5 max-w-sm text-body text-ink-soft">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "That didn't work.",
  description = 'Please try again.',
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert">
      <EmptyState
        pose="error"
        title={title}
        description={description}
        className={className}
        action={
          onRetry && (
            <Button variant="secondary" icon={<RefreshCw className="size-4" aria-hidden />} onClick={onRetry}>
              Try again
            </Button>
          )
        }
      />
    </div>
  );
}
