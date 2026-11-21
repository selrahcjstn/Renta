import { BadgeCheck, CalendarCheck2, HandCoins, Inbox, LayoutGrid, MapPinned, MessagesSquare, PackageOpen, type LucideIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { ITEMS } from '../../../mocks/sample-data';
import { cx } from '../../../shared/lib/cx';
import { formatPeso, formatRate } from '../../../shared/lib/format';
import { estimateTotal, toCentavos } from '../../../shared/lib/money';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { Reveal, SectionIntro } from './Reveal';

type Audience = 'renters' | 'owners';

const BENEFITS: Record<Audience, { icon: LucideIcon; title: string; text: string }[]> = {
  renters: [
    { icon: MapPinned, title: 'Nearby first', text: 'Shops sorted by approximate distance from the area you pick, with or without GPS.' },
    { icon: MessagesSquare, title: 'Ask before you commit', text: 'Private chat with the owner, linked to the item you are asking about.' },
    { icon: CalendarCheck2, title: 'Everything on record', text: 'Dates, rate and pickup plan confirmed by both of you and kept in your history.' },
  ],
  owners: [
    { icon: LayoutGrid, title: 'A shop page in minutes', text: 'List items with rates per hour, day, week or month, plus your own conditions.' },
    { icon: Inbox, title: 'Requests, organized', text: 'Accept or decline with the dates in front of you. Overlapping bookings are blocked.' },
    { icon: PackageOpen, title: 'Handover and return', text: 'Record when an item leaves and comes back. Overdue rentals are flagged for you.' },
  ],
};

/** "For renters / For owners" with an estimate calculator that matches the chosen side. */
export function AudienceSection() {
  const [audience, setAudience] = useState<Audience>('renters');

  return (
    <section id="owners" className="relative scroll-mt-24 py-20 md:py-28" aria-labelledby="audience-title">
      <div className="mx-auto max-w-6xl px-[var(--page-gutter)]">
        <SectionIntro
          eyebrow="Two sides, one place"
          title={<span id="audience-title">Made for people who rent, and people who lend.</span>}
        />

        <Reveal className="mt-10 flex justify-center">
          <div role="tablist" aria-label="Audience" className="clay-panel relative inline-grid grid-cols-2 rounded-full p-1.5">
            <span
              className={cx(
                'absolute inset-y-1.5 left-1.5 w-[calc(50%-6px)] rounded-full bg-white shadow-card transition-transform duration-300 ease-bounce',
                audience === 'owners' && 'translate-x-full',
              )}
              aria-hidden
            />
            {(['renters', 'owners'] as const).map((a) => (
              <button
                key={a}
                role="tab"
                type="button"
                aria-selected={audience === a}
                onClick={() => setAudience(a)}
                className={cx('relative min-h-11 rounded-full px-6 text-label font-bold transition-colors sm:px-8', audience === a ? 'text-ink' : 'text-ink-soft')}
              >
                {a === 'renters' ? 'I want to rent' : 'I have things to lend'}
              </button>
            ))}
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <ul key={audience} className="flex flex-col gap-3">
            {BENEFITS[audience].map((b, i) => (
              <li key={b.title} className="surface-card flex gap-4 rounded-2xl p-5 animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                <span className="clay-panel grid size-12 shrink-0 place-items-center rounded-xl text-primary">
                  <b.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-h4 font-semibold text-ink">{b.title}</span>
                  <span className="mt-1 block text-body text-ink-soft">{b.text}</span>
                </span>
              </li>
            ))}
            <li className="pt-2">
              <ButtonLink to={audience === 'renters' ? paths.search : paths.welcome} className="rounded-full px-6">
                {audience === 'renters' ? 'Start browsing' : 'Open your shop'}
              </ButtonLink>
            </li>
          </ul>

          <Reveal delay={100}>{audience === 'renters' ? <RenterEstimate /> : <OwnerEstimate />}</Reveal>
        </div>
      </div>
    </section>
  );
}

function CalculatorShell({ title, children, total, caption }: { title: string; children: ReactNode; total: string; caption: string }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-[0_40px_80px_-40px_rgba(39,36,43,0.8)] md:p-8">
      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-primary/40 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-lavender/30 blur-3xl" aria-hidden />
      <div className="relative">
        <p className="text-label font-semibold text-white/70">{title}</p>
        <div className="mt-5 flex flex-col gap-5">{children}</div>
        <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <p className="text-caption text-white/70">{caption}</p>
          <p className="tabular mt-1 text-[2.5rem] font-bold leading-none tracking-tight" aria-live="polite">
            {formatPeso(total)}
          </p>
        </div>
        <p className="mt-4 flex items-start gap-2 text-caption text-white/70">
          <HandCoins className="mt-0.5 size-4 shrink-0" aria-hidden />
          An estimate only. Payment is arranged directly between renter and owner; Renta never collects or holds money.
        </p>
      </div>
    </div>
  );
}

function RenterEstimate() {
  const itemId = useId();
  const daysId = useId();
  const options = ITEMS.filter((i) => i.status === 'active' && i.rateUnit === 'day');
  const [selected, setSelected] = useState(options[0]!.id);
  const [days, setDays] = useState(2);
  const item = options.find((o) => o.id === selected) ?? options[0]!;

  return (
    <CalculatorShell title="Estimate a rental" total={estimateTotal(item.rate, days)} caption={`${formatRate(item.rate, item.rateUnit)} × ${days} ${days === 1 ? 'day' : 'days'}`}>
      <div>
        <label htmlFor={itemId} className="text-caption font-semibold text-white/80">
          Item
        </label>
        <select
          id={itemId}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-white/10 px-4 text-body-lg text-white outline-none focus:border-white/50 [&>option]:text-ink"
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} · {formatRate(o.rate, o.rateUnit)}
            </option>
          ))}
        </select>
      </div>
      <Slider id={daysId} label="Days" value={days} min={1} max={14} onChange={setDays} suffix={days === 1 ? 'day' : 'days'} />
    </CalculatorShell>
  );
}

function OwnerEstimate() {
  const rateId = useId();
  const daysId = useId();
  const [rate, setRate] = useState('450');
  const [days, setDays] = useState(8);
  const valid = /^\d{1,7}(\.\d{1,2})?$/.test(rate) && toCentavos(rate) > 0n;

  return (
    <CalculatorShell title="What could one item earn in a month?" total={valid ? estimateTotal(rate, days) : '0'} caption={valid ? `₱${rate} / day × ${days} rented days` : 'Enter a daily rate'}>
      <div>
        <label htmlFor={rateId} className="text-caption font-semibold text-white/80">
          Your daily rate (₱)
        </label>
        <input
          id={rateId}
          inputMode="decimal"
          value={rate}
          onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))}
          aria-invalid={!valid}
          className="tabular mt-2 h-12 w-full rounded-xl border border-white/15 bg-white/10 px-4 text-body-lg text-white outline-none focus:border-white/50"
        />
      </div>
      <Slider id={daysId} label="Rented days per month" value={days} min={1} max={30} onChange={setDays} suffix="days" />
      <p className="flex items-center gap-2 text-caption text-white/70">
        <BadgeCheck className="size-4" aria-hidden /> Renta takes no commission. You agree on the price with each renter.
      </p>
    </CalculatorShell>
  );
}

function Slider({ id, label, value, min, max, onChange, suffix }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void; suffix: string }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-caption font-semibold text-white/80">
          {label}
        </label>
        <span className="tabular text-label font-bold">
          {value} {suffix}
        </span>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-3 w-full cursor-pointer accent-primary-soft" />
    </div>
  );
}
