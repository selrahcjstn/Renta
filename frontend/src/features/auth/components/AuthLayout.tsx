import { CalendarCheck2, Check, MapPin, MessageCircle } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import cloud from '../../../assets/landing/cloud.svg';
import hills from '../../../assets/landing/hills.svg';
import { BrandLogo } from '../../../shared/brand/BrandLogo';
import { PipAvatar, PipMascot, type PipPose } from '../../../shared/brand/PipMascot';
import { paths } from '../../../shared/routing/paths';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  pose: PipPose;
  children: ReactNode;
}

/**
 * Split screen: a calm, solid form on the left (forms never sit on glass, design.md 10.11) and a
 * clay-and-glass stage with Pip on the right. On phones the stage shrinks to a small Pip header.
 */
export function AuthLayout({ title, subtitle, pose, children }: AuthLayoutProps) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · Renta`;
    return () => {
      document.title = previous;
    };
  }, [title]);

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative flex flex-col px-[var(--page-gutter)] py-6 sm:px-10 lg:px-16">
        <Link to={paths.landing} aria-label="Renta home" className="self-start rounded-md">
          <BrandLogo />
        </Link>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <span className="clay-panel mb-6 grid size-16 place-items-center rounded-2xl lg:hidden">
            <PipAvatar pose={pose === 'excited' ? 'excited' : 'default'} className="w-12" />
          </span>
          <h1 className="text-h1 font-bold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-body-lg text-ink-soft">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </main>

        <p className="text-center text-caption text-ink-muted lg:text-left">
          Renta connects renters and owners. Payment and handover happen directly between you.
        </p>
      </div>

      {/* Stage */}
      <aside aria-hidden className="mesh-bg relative hidden overflow-hidden lg:block">
        <img src={cloud} alt="" className="absolute left-[10%] top-[12%] w-40 animate-float opacity-90" />
        <img src={cloud} alt="" className="absolute right-[12%] top-[24%] w-28 animate-float opacity-80" style={{ animationDelay: '-2s' }} />
        <img src={hills} alt="" className="absolute inset-x-0 bottom-0 h-64 w-full object-cover object-top" />

        <div className="absolute inset-0 grid place-items-center">
          <div className="relative w-[440px]">
            <div className="absolute inset-[6%] rounded-full bg-white/60 shadow-[inset_0_2px_40px_rgba(255,255,255,0.9)]" />
            <PipMascot pose={pose} className="relative mx-auto w-[78%] drop-shadow-[0_30px_40px_rgba(217,101,31,0.25)]" />

            <div className="glass-panel absolute -left-10 top-[14%] flex items-center gap-3 rounded-2xl p-2.5 pr-4 animate-pop" style={{ animationDelay: '150ms' }}>
              <span className="grid size-10 place-items-center rounded-xl bg-discovery text-primary">
                <MapPin className="size-5" />
              </span>
              <span>
                <span className="block text-caption text-ink-soft">Shops near you</span>
                <span className="block text-label font-bold text-ink">Malolos, Bulacan</span>
              </span>
            </div>

            <div className="glass-panel absolute -right-8 top-[42%] flex items-center gap-2.5 rounded-2xl p-2.5 pr-4 animate-pop" style={{ animationDelay: '300ms' }}>
              <span className="grid size-10 place-items-center rounded-xl bg-lavender-light text-agreement-ink">
                <MessageCircle className="size-5" />
              </span>
              <span className="text-label font-semibold text-ink">“Yes, available po!”</span>
            </div>

            <div className="glass-panel absolute -left-14 bottom-0 flex items-center gap-2 rounded-full py-2 pl-2 pr-4 animate-pop" style={{ animationDelay: '450ms' }}>
              <span className="grid size-8 place-items-center rounded-full bg-success text-white">
                <Check className="size-4" strokeWidth={3} />
              </span>
              <span className="text-label font-bold text-ink">Agreement confirmed</span>
              <CalendarCheck2 className="size-4 text-ink-soft" />
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-10 text-center">
          <p className="text-h3 font-bold tracking-tight text-ink">Find. Rent. Connect.</p>
          <p className="mt-1 text-body text-ink-soft">Rentals from people and shops around you.</p>
        </div>
      </aside>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-4 text-caption font-medium text-ink-muted">
      <span className="h-px flex-1 bg-line" />
      or with email
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
