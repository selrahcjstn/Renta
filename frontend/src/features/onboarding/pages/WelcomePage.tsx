import { ArrowRight, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../../shared/brand/BrandLogo';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { ButtonLink } from '../../../shared/ui/Button';
import { paths } from '../../../shared/routing/paths';

const POINTS = [
  { icon: MapPin, title: 'Nearby first', text: 'Shops and items around the area you choose.' },
  { icon: MessageCircle, title: 'Talk directly', text: 'Message owners before you send a request.' },
  { icon: ShieldCheck, title: 'Clear records', text: 'Both of you confirm the same rental details.' },
];

/** Welcome / onboarding (design.md 12.1). */
export function WelcomePage() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-discovery">
      <div className="pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-peach/40 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-20 -top-16 size-96 rounded-full bg-lavender/50 blur-3xl" aria-hidden />

      <div className="page relative flex min-h-dvh flex-col py-6 md:grid md:grid-cols-2 md:items-center md:gap-10 md:py-0">
        <BrandLogo tagline className="md:absolute md:left-[var(--page-gutter)] md:top-8" />

        <div className="relative mx-auto mt-6 grid w-full max-w-sm place-items-center md:order-2 md:mt-0 md:max-w-md">
          <div className="clay-panel absolute bottom-6 h-20 w-3/4 rounded-[50%] opacity-80" aria-hidden />
          <PipMascot pose="default" className="relative w-60 md:w-80" label="Pip the fox waving hello" />
          <div className="glass-panel absolute -right-1 top-10 hidden items-center gap-2 rounded-full py-2 pl-2 pr-4 text-label font-semibold sm:flex animate-pop">
            <span className="grid size-8 place-items-center rounded-full bg-primary text-white">
              <MapPin className="size-4" aria-hidden />
            </span>
            Rental shops near you
          </div>
        </div>

        <div className="mt-auto pb-4 md:order-1 md:mt-0">
          <h1 className="text-display font-bold tracking-tight text-ink md:text-[3.25rem] md:leading-[1.05]">
            Find what you need, <span className="text-primary">right around you.</span>
          </h1>
          <p className="mt-3 max-w-md text-body-lg text-ink-soft">
            Discover nearby rental shops and items, talk with owners, and keep every rental organized
            from request to return.
          </p>

          <ul className="mt-6 hidden gap-3 md:grid">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="clay-panel grid size-11 shrink-0 place-items-center rounded-md text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="text-ink-soft">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to={paths.home} className="sm:min-w-48">
              Get started
              <ArrowRight className="size-5" aria-hidden />
            </ButtonLink>
            <ButtonLink to={paths.profile} variant="secondary">
              Sign in
            </ButtonLink>
          </div>
          <p className="mt-4 text-caption text-ink-soft">
            Payment and handover are arranged directly between you and the owner.
          </p>
        </div>
      </div>
    </div>
  );
}
