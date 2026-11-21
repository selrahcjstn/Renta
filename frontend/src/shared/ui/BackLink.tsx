import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cx } from '../lib/cx';

/** Goes back in history, or to `fallback` when the page was opened directly. */
export function BackButton({ fallback = '/', tone = 'surface', className }: { fallback?: string; tone?: 'surface' | 'glass'; className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => void (window.history.length > 1 ? navigate(-1) : navigate(fallback))}
      className={cx(
        'grid size-11 place-items-center rounded-md text-ink transition-transform active:scale-95',
        tone === 'glass' ? 'glass-panel' : 'border border-line bg-surface',
        className,
      )}
    >
      <ArrowLeft className="size-5" aria-hidden />
    </button>
  );
}
