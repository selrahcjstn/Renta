import { Check, CheckCircle2, Circle, FileSignature, MessageCircle, Search, Truck, type LucideIcon } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { PipMascot, type PipPose } from '../../../shared/brand/PipMascot';
import { cx } from '../../../shared/lib/cx';
import { useCycle } from '../hooks';
import { Reveal, SectionIntro } from './Reveal';

interface Step {
  title: string;
  text: string;
  icon: LucideIcon;
  pose: PipPose;
  screen: ComponentType;
}

const STEPS: Step[] = [
  {
    title: 'Find it nearby',
    text: 'Search by item, shop or category and see approximate distances from the area you choose.',
    icon: Search,
    pose: 'searching',
    screen: FindScreen,
  },
  {
    title: 'Talk to the owner',
    text: 'Ask about condition, pickup and timing in a private chat before you commit to anything.',
    icon: MessageCircle,
    pose: 'default',
    screen: ChatScreen,
  },
  {
    title: 'Agree on the details',
    text: 'Both of you confirm the same version of dates, rate and terms. Changes need a fresh confirmation.',
    icon: FileSignature,
    pose: 'thinking',
    screen: AgreementScreen,
  },
  {
    title: 'Track to the return',
    text: 'Handover, return and completion are recorded with timestamps, so nobody has to remember.',
    icon: Truck,
    pose: 'success',
    screen: TrackScreen,
  },
];

const STEP_MS = 5000;

export function HowItWorks() {
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useCycle(STEPS.length, STEP_MS, paused);
  const step = STEPS[index]!;
  const Screen = step.screen;

  return (
    <section id="how" className="relative scroll-mt-24 overflow-hidden bg-discovery py-20 md:py-28" aria-labelledby="how-title">
      <div className="pointer-events-none absolute -right-40 top-10 size-[480px] rounded-full bg-lavender/40 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-[var(--page-gutter)]">
        <SectionIntro eyebrow="How it works" title={<span id="how-title">From “anyone have one?” to returned, in four steps.</span>} />

        <div
          className="mt-14 grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,0.9fr)]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <Reveal>
            <div role="tablist" aria-label="Steps" aria-orientation="vertical" className="flex flex-col gap-2">
              {STEPS.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.title}
                    role="tab"
                    type="button"
                    id={`how-tab-${i}`}
                    aria-selected={active}
                    aria-controls="how-panel"
                    onClick={() => setIndex(i)}
                    className={cx(
                      'group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-300 md:p-5',
                      active ? 'bg-white shadow-floating' : 'hover:bg-white/50',
                    )}
                  >
                    <span className="flex items-start gap-4">
                      <span
                        className={cx(
                          'grid size-11 shrink-0 place-items-center rounded-xl transition-all duration-300',
                          active ? 'clay-button' : 'bg-white/70 text-ink-soft',
                        )}
                      >
                        <s.icon className="size-5" aria-hidden />
                      </span>
                      <span>
                        <span className="text-caption font-bold uppercase tracking-[0.12em] text-ink-muted">Step {i + 1}</span>
                        <span className="mt-0.5 block text-h4 font-semibold text-ink">{s.title}</span>
                        <span className={cx('grid transition-all duration-300', active ? 'mt-1 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                          <span className="overflow-hidden text-body text-ink-soft">{s.text}</span>
                        </span>
                      </span>
                    </span>
                    {active && !paused && (
                      <span
                        key={index}
                        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary"
                        style={{ animation: `progress ${STEP_MS}ms linear both` }}
                        aria-hidden
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Phone */}
          <Reveal delay={120} className="mx-auto">
            <div id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${index}`} className="relative w-[280px] rounded-[44px] bg-ink p-2.5 shadow-[0_40px_80px_-30px_rgba(39,36,43,0.55)]">
              <div className="absolute left-1/2 top-4 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
              <div className="relative h-[540px] overflow-hidden rounded-[36px] bg-canvas">
                <div key={index} className="h-full animate-rise">
                  <Screen />
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={200} className="hidden lg:block">
            <div className="clay-panel relative mx-auto grid aspect-square w-full max-w-xs place-items-center rounded-full">
              <PipMascot key={step.pose} pose={step.pose} className="w-3/4 animate-pop" />
            </div>
            <p className="mt-5 text-center text-body text-ink-soft" aria-live="polite">
              Pip walks you through each step.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function ScreenHeader({ title }: { title: string }) {
  return (
    <div className="px-5 pb-3 pt-12">
      <p className="text-h4 font-bold text-ink">{title}</p>
    </div>
  );
}

function FindScreen() {
  const rows = [
    ['Canon EOS 250D', '₱500 / day', '~400 m'],
    ['6-person dome tent', '₱450 / day', '~7.3 km'],
    ['Cordless drill set', '₱80 / hour', '~5.2 km'],
  ];
  return (
    <div>
      <ScreenHeader title="Discover" />
      <div className="mx-4 flex h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-caption text-ink-muted">
        <Search className="size-4" aria-hidden /> camera
      </div>
      <div className="mx-4 mt-4 flex flex-col gap-2.5">
        {rows.map(([name, price, km], i) => (
          <div key={name} className="surface-card flex items-center gap-3 rounded-xl p-2.5 animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
            <span className="size-12 rounded-lg bg-discovery" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-caption font-semibold text-ink">{name}</span>
              <span className="text-micro text-ink-soft">{km}</span>
            </span>
            <span className="text-caption font-bold text-primary">{price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatScreen() {
  const lines: [boolean, string][] = [
    [true, 'Hi! Is the camera free this weekend?'],
    [false, 'Yes, available po. Sat to Mon works.'],
    [true, 'Can I pick it up at 10 AM?'],
    [false, 'Sure! Bring a valid ID.'],
  ];
  return (
    <div>
      <ScreenHeader title="TechRental Hub" />
      <div className="flex flex-col gap-2 px-4">
        {lines.map(([mine, text], i) => (
          <p
            key={text}
            className={cx(
              'max-w-[80%] rounded-2xl px-3.5 py-2 text-caption animate-rise',
              mine ? 'self-end rounded-br-md bg-primary text-white' : 'self-start rounded-bl-md border border-line bg-white text-ink',
            )}
            style={{ animationDelay: `${i * 260}ms` }}
          >
            {text}
          </p>
        ))}
      </div>
    </div>
  );
}

function AgreementScreen() {
  const [renter, setRenter] = useState(true);
  const [owner, setOwner] = useState(false);
  return (
    <div>
      <ScreenHeader title="Agreement v2" />
      <div className="surface-card mx-4 rounded-xl p-4 text-caption">
        {[
          ['Pickup', 'Sat, 10:00 AM'],
          ['Return', 'Mon, 10:00 AM'],
          ['Rate', '₱500 / day'],
          ['Estimate', '₱1,000.00'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-line py-2 last:border-0">
            <span className="text-ink-soft">{k}</span>
            <span className="font-semibold text-ink">{v}</span>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-3 grid gap-2">
        {[
          ['You', renter, setRenter],
          ['Owner', owner, setOwner],
        ].map(([who, done, set]) => (
          <button
            key={who as string}
            type="button"
            onClick={() => (set as (v: boolean) => void)(!(done as boolean))}
            className={cx(
              'flex items-center gap-2 rounded-xl px-3 py-2.5 text-caption font-semibold transition-colors',
              done ? 'bg-success-tint text-success-ink' : 'bg-warning-tint text-warning-ink',
            )}
          >
            {done ? <CheckCircle2 className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />}
            {who as string}: {done ? 'acknowledged' : 'tap to acknowledge'}
          </button>
        ))}
        <p className={cx('rounded-xl px-3 py-2 text-center text-caption font-bold transition-colors', renter && owner ? 'bg-ink text-white' : 'bg-white text-ink-muted')}>
          {renter && owner ? 'Agreement confirmed' : 'Waiting for both sides'}
        </p>
      </div>
    </div>
  );
}

function TrackScreen() {
  const steps = ['Request sent', 'Owner accepted', 'Agreement confirmed', 'Item handed over', 'Returned', 'Completed'];
  return (
    <div>
      <ScreenHeader title="Rental tracking" />
      <ol className="px-5">
        {steps.map((s, i) => (
          <li key={s} className="relative flex gap-3 pb-4 last:pb-0 animate-rise" style={{ animationDelay: `${i * 110}ms` }}>
            {i < steps.length - 1 && <span className="absolute left-[11px] top-6 h-full w-0.5 bg-success/60" aria-hidden />}
            <span className="relative grid size-6 shrink-0 place-items-center rounded-full bg-success text-white">
              <Check className="size-3.5" strokeWidth={3} aria-hidden />
            </span>
            <span className="text-caption font-semibold text-ink">{s}</span>
          </li>
        ))}
      </ol>
      <p className="mx-4 mt-4 rounded-xl bg-success-tint px-3 py-2.5 text-center text-caption font-bold text-success-ink">All done! Rental complete.</p>
    </div>
  );
}
