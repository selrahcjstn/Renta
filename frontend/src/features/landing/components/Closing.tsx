import { ArrowRight, ChevronDown, Flag, HandCoins, LocateOff, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import hills from '../../../assets/landing/hills.svg';
import { BrandLogo } from '../../../shared/brand/BrandLogo';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { Reveal, SectionIntro } from './Reveal';

const PROMISES: { icon: LucideIcon; title: string; text: string; tint: string }[] = [
  { icon: HandCoins, title: 'Your money stays yours', text: 'Renta never collects, holds or moves payments. You pay the owner directly.', tint: 'from-[#fff0eb] to-[#ffe1dc]' },
  { icon: LocateOff, title: 'Your location stays private', text: 'Location is optional, used only for distances, and never shown to owners.', tint: 'from-[#efedff] to-[#e3defc]' },
  { icon: ShieldCheck, title: 'Same details, both sides', text: 'An agreement counts only when renter and owner confirm the same version.', tint: 'from-[#e6f6ef] to-[#d6f0e4]' },
  { icon: Flag, title: 'Report anything off', text: 'Listings, shops and messages can be reported for review by moderators.', tint: 'from-[#fdf3e2] to-[#fbe8c8]' },
];

export function Promises() {
  return (
    <section className="py-20 md:py-28" aria-labelledby="promise-title">
      <div className="mx-auto max-w-6xl px-[var(--page-gutter)]">
        <SectionIntro eyebrow="Honest by design" title={<span id="promise-title">What Renta does, and what it never does.</span>} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((p, i) => (
            <Reveal key={p.title} delay={i * 80}>
              <div className={cx('group relative h-full overflow-hidden rounded-3xl bg-gradient-to-br p-6 transition-transform duration-300 hover:-translate-y-1', p.tint)}>
                <span className="glass-panel grid size-12 place-items-center rounded-2xl text-ink transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]">
                  <p.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 text-h4 font-semibold text-ink">{p.title}</h3>
                <p className="mt-2 text-body text-ink-soft">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  { q: 'Does Renta handle payment?', a: 'No. Renta helps you find, talk and agree. The renter and owner arrange payment and handover directly. Any total you see in the app is an estimate based on the agreed rate and dates.' },
  { q: 'Is an acknowledged agreement a legal contract?', a: 'It is a shared record of what both of you confirmed: item, dates, rate and terms, with who confirmed and when. It does not replace a separately signed contract where one is required.' },
  { q: 'Do I have to share my location?', a: 'No. You can pick an area by hand. If you choose to use GPS, it only calculates approximate distances in your browser and is never shown to shop owners.' },
  { q: 'What stops two people booking the same item?', a: 'For single items, the server refuses to confirm rentals whose dates overlap, so an owner can’t accidentally double-book.' },
  { q: 'Can I rent out things I own as an individual?', a: 'Yes. A provider profile can be an individual owner or a registered rental business, and the profile says which.' },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  return (
    <section id="faq" className="scroll-mt-24 py-20 md:py-28" aria-labelledby="faq-title">
      <div className="mx-auto max-w-3xl px-[var(--page-gutter)]">
        <SectionIntro eyebrow="Questions" title={<span id="faq-title">Good to know.</span>} />
        <Reveal className="mt-10 flex flex-col gap-3">
          {FAQS.map((f, i) => {
            const expanded = open === i;
            return (
              <div key={f.q} className={cx('rounded-2xl border transition-all duration-300', expanded ? 'border-white bg-white shadow-floating' : 'border-line bg-white/60')}>
                <h3>
                  <button
                    type="button"
                    id={`${base}-q${i}`}
                    aria-expanded={expanded}
                    aria-controls={`${base}-a${i}`}
                    onClick={() => setOpen(expanded ? null : i)}
                    className="flex min-h-16 w-full items-center justify-between gap-4 px-5 text-left text-body-lg font-semibold text-ink"
                  >
                    {f.q}
                    <span className={cx('grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300', expanded ? 'rotate-180 bg-primary text-white' : 'bg-canvas text-ink-soft')}>
                      <ChevronDown className="size-4" aria-hidden />
                    </span>
                  </button>
                </h3>
                <div
                  id={`${base}-a${i}`}
                  role="region"
                  aria-labelledby={`${base}-q${i}`}
                  className={cx('grid transition-all duration-300 ease-standard', expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
                  hidden={!expanded}
                >
                  <p className="overflow-hidden px-5 pb-5 text-body-lg text-ink-soft">{f.a}</p>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-3 pb-6 md:px-6" aria-labelledby="cta-title">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[40px] bg-brand px-6 pb-0 pt-14 text-white md:px-14 md:pt-16">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-white/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 right-10 size-96 rounded-full bg-lavender/40 blur-3xl" aria-hidden />
        <div className="relative grid items-end gap-8 md:grid-cols-[1.6fr_1fr]">
          <div className="pb-14 md:pb-20">
            <h2 id="cta-title" className="text-h1 font-bold leading-[1.05] tracking-tight md:text-[3.25rem]">
              Need it this weekend? <br className="hidden md:block" />
              Someone nearby has it.
            </h2>
            <p className="mt-4 max-w-md text-body-lg text-white/85">Find. Rent. Connect. Start browsing now — no account needed to look around.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={paths.home}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-primary-dark shadow-[0_14px_30px_-10px_rgba(0,0,0,0.35)] transition-transform hover:-translate-y-0.5"
              >
                Open the app <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link to={paths.welcome} className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/50 px-7 font-semibold text-white transition-colors hover:bg-white/10">
                Take the tour
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-64 md:w-80">
            <PipMascot pose="success" className="relative z-10 w-full drop-shadow-[0_30px_30px_rgba(120,20,30,0.35)]" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

const YEAR = new Date().getFullYear();

export function LandingFooter() {
  return (
    <footer className="relative mt-10 overflow-hidden">
      <img src={hills} alt="" className="pointer-events-none block h-32 w-full object-cover object-top opacity-80" />
      <div className="bg-[#ffe3dc]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-[var(--page-gutter)] pb-10 pt-2 md:flex-row md:items-center md:justify-between">
          <div>
            <BrandLogo tagline />
            <p className="mt-3 max-w-sm text-caption text-ink-soft">
              A local rental marketplace. Renta connects renters and owners and records the rental journey; payment and handover happen directly between them.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-label font-semibold text-ink-soft">
            <a href="#discover" className="hover:text-ink">Discover</a>
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <Link to={paths.home} className="hover:text-ink">Open the app</Link>
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-[var(--page-gutter)] pb-8 text-caption text-ink-soft">
          © {YEAR} Renta. <span className="italic">Rent smarter. Live better.</span>
        </p>
      </div>
    </footer>
  );
}

