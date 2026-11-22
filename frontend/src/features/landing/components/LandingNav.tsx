import { ArrowRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BrandLogo } from '../../../shared/brand/BrandLogo';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { useActiveSection } from '../hooks';

export const SECTIONS = [
  { id: 'discover', label: 'Discover' },
  { id: 'how', label: 'How it works' },
  { id: 'owners', label: 'For owners' },
  { id: 'pip', label: 'Meet Pip' },
  { id: 'faq', label: 'FAQ' },
];

/** Floating glass navigation with scroll spy and a full-screen menu on phones. */
export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection(SECTIONS.map((s) => s.id));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6">
      <div
        className={cx(
          'mx-auto flex h-16 max-w-6xl items-center gap-4 rounded-2xl px-3 pl-4 transition-[background-color,box-shadow,border-color] duration-300',
          scrolled ? 'glass-panel' : 'border border-transparent',
        )}
      >
        <Link to={paths.landing} aria-label="Renta home" className="rounded-md">
          <BrandLogo />
        </Link>
        <nav aria-label="Sections" className="mx-auto hidden items-center gap-1 lg:flex">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-current={active === s.id ? 'true' : undefined}
              className={cx(
                'relative rounded-full px-4 py-2 text-label font-semibold transition-colors',
                active === s.id ? 'bg-white text-ink shadow-card' : 'text-ink-soft hover:text-ink',
              )}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 sm:flex lg:ml-0">
          <Link to={paths.signIn} className="rounded-full px-4 py-2 text-label font-semibold text-ink-soft hover:text-ink">
            Sign in
          </Link>
          <ButtonLink to={paths.home} size="sm" className="rounded-full px-5">
            Open the app
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="ml-auto grid size-11 place-items-center rounded-md text-ink sm:ml-0 lg:hidden"
        >
          <Menu className="size-6" aria-hidden />
        </button>
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-canvas/95 p-4 backdrop-blur-xl animate-rise lg:hidden">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-11 place-items-center rounded-md">
              <X className="size-6" aria-hidden />
            </button>
          </div>
          <nav aria-label="Sections" className="mt-10 flex flex-col gap-1">
            {SECTIONS.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-4 text-h3 font-bold tracking-tight text-ink animate-rise hover:bg-white"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {s.label}
                <ArrowRight className="size-5 text-ink-muted" aria-hidden />
              </a>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <ButtonLink to={paths.home} block>
              Open the app
            </ButtonLink>
            <ButtonLink to={paths.signIn} variant="secondary" block>
              Sign in
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
