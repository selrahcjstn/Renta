import { Check, MapPin, Search, Sparkles } from 'lucide-react';
import { useState, type CSSProperties, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import clayPin from '../../../assets/landing/clay-pin.svg';
import cloud from '../../../assets/landing/cloud.svg';
import hills from '../../../assets/landing/hills.svg';
import { PipAvatar, PipMascot } from '../../../shared/brand/PipMascot';
import { searchPath } from '../../../shared/routing/paths';
import { useCycle, usePointerParallax } from '../hooks';

const WORDS = ['cameras', 'tents', 'power tools', 'party speakers', 'laptops'];
const QUICK = ['Camera', 'Tent', 'Drill', 'Speaker'];

const depth = (d: number) => ({ '--depth': d }) as CSSProperties;

export function Hero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [word] = useCycle(WORDS.length, 2400, focused);
  const { ref: heroRef, onPointerMove, onPointerLeave } = usePointerParallax<HTMLElement>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void navigate(searchPath({ q: query.trim() }));
  };

  return (
    <section
      ref={heroRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="mesh-bg relative isolate overflow-hidden pt-28 md:pt-36"
      aria-labelledby="hero-title"
    >
      {/* Atmosphere */}
      <img src={cloud} alt="" className="parallax-layer pointer-events-none absolute left-[4%] top-28 w-32 opacity-90 md:w-44" style={depth(-14)} />
      <img src={cloud} alt="" className="parallax-layer pointer-events-none absolute right-[6%] top-40 w-24 opacity-80 md:w-36" style={depth(-22)} />
      <img src={cloud} alt="" className="parallax-layer pointer-events-none absolute left-[46%] top-20 hidden w-20 opacity-60 lg:block" style={depth(-8)} />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-[var(--page-gutter)] lg:grid-cols-[1.08fr_1fr] lg:gap-6">
        <div className="relative z-10 text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-white bg-white/70 py-1.5 pl-1.5 pr-4 text-label font-semibold text-ink shadow-card backdrop-blur animate-rise">
            <span className="grid size-6 place-items-center rounded-full bg-primary text-white">
              <Sparkles className="size-3.5" aria-hidden />
            </span>
            Local rentals, made friendly
          </p>

          <h1 id="hero-title" className="mt-6 text-[2.6rem] font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[3.4rem] lg:text-[4.4rem]">
            Rent{' '}
            <span className="relative block [perspective:600px] sm:inline-block sm:min-w-[5ch]">
              <span key={word} className="animate-word text-gradient">
                {WORDS[word]}
              </span>
            </span>
            <br className="hidden sm:block" />
            right around you.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-body-lg text-ink-soft md:text-[1.125rem] md:leading-relaxed lg:mx-0">
            Discover nearby rental shops, message owners directly, agree on the details together and
            track every rental from request to return.
          </p>

          <form
            role="search"
            onSubmit={submit}
            className="glass-panel glow-ring mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full p-2 pl-5 lg:mx-0"
          >
            <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              What do you want to rent?
            </label>
            <input
              id="hero-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={`Try “${WORDS[word]}”`}
              className="h-12 min-w-0 flex-1 bg-transparent text-body-lg text-ink outline-none placeholder:text-ink-muted"
            />
            <button type="submit" className="clay-button inline-flex h-12 shrink-0 items-center gap-2 rounded-full px-5 font-semibold sm:px-6">
              <span className="hidden sm:inline">Search</span>
              <Search className="size-5 sm:hidden" aria-hidden />
              <span className="sr-only sm:hidden">Search</span>
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            <span className="text-caption text-ink-muted">Popular:</span>
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void navigate(searchPath({ q }))}
                className="rounded-full border border-white bg-white/60 px-3 py-1.5 text-caption font-semibold text-ink-soft transition-colors hover:bg-white hover:text-ink"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Stage: Pip, a clay pin and floating glass cards */}
        <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-hidden>
          <div className="absolute inset-[8%] rounded-full bg-gradient-to-br from-white/80 to-lavender-light/40 shadow-[inset_0_2px_30px_rgba(255,255,255,0.9)]" />
          <div className="absolute inset-[18%] rounded-full border border-white/70" />
          <img src={clayPin} alt="" className="parallax-layer absolute right-[6%] top-[4%] w-[30%] drop-shadow-[0_24px_30px_rgba(201,47,58,0.25)] animate-float" style={{ ...depth(18), animationDelay: '-1.5s' }} />
          <PipMascot pose="discovering" className="parallax-layer absolute bottom-[10%] left-[14%] w-[62%] drop-shadow-[0_30px_40px_rgba(217,101,31,0.25)]" style={depth(8)} />

          <div className="parallax-layer glass-panel absolute left-0 top-[18%] flex items-center gap-3 rounded-2xl p-2.5 pr-4 animate-pop sm:left-[-4%]" style={{ ...depth(-16), animationDelay: '200ms' }}>
            <span className="grid size-11 place-items-center rounded-xl bg-discovery">
              <MapPin className="size-5 text-primary" />
            </span>
            <span className="text-left">
              <span className="block text-caption text-ink-soft">Nearby</span>
              <span className="block text-label font-bold text-ink">TechRental Hub · ~400 m</span>
            </span>
          </div>

          <div className="parallax-layer glass-panel absolute bottom-[14%] right-0 w-48 rounded-2xl p-3 animate-pop sm:right-[-2%]" style={{ ...depth(-24), animationDelay: '400ms' }}>
            <div className="flex items-center justify-between">
              <span className="text-caption font-semibold text-ink-soft">Canon EOS 250D</span>
              <span className="rounded-full bg-success-tint px-2 py-0.5 text-micro font-bold text-success-ink">Available</span>
            </div>
            <p className="tabular mt-1 text-h3 font-bold text-primary">
              ₱500<span className="text-body font-semibold text-ink-soft"> / day</span>
            </p>
          </div>

          <div className="parallax-layer glass-panel absolute bottom-[4%] left-[2%] flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 animate-pop" style={{ ...depth(-30), animationDelay: '600ms' }}>
            <span className="clay-panel grid size-8 place-items-center rounded-full">
              <PipAvatar pose="excited" className="w-6" />
            </span>
            <Check className="size-4 text-success" />
            <span className="text-caption font-bold text-ink">Owner accepted</span>
          </div>
        </div>
      </div>

      <img src={hills} alt="" className="pointer-events-none relative -mt-16 block h-40 w-full object-cover object-top md:-mt-28 md:h-64" />
    </section>
  );
}
