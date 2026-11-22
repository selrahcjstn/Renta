import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Dialog that becomes a bottom sheet on phones (design.md 10.12). Uses the native <dialog>, so
 * focus is trapped, Escape closes it and the page behind is inert.
 */
export function Sheet({ open, title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-lg rounded-t-xl bg-surface p-0 text-ink shadow-floating backdrop:bg-[rgba(39,36,43,0.38)] backdrop:backdrop-blur-[2px] open:animate-rise sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-xl"
    >
      {open && (
        <div className="max-h-[85dvh] overflow-y-auto p-6 pt-3 sm:pt-6">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden />
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id={titleId} className="text-h4 font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-11 place-items-center rounded-md text-ink-soft hover:bg-primary-tint hover:text-primary-dark"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
