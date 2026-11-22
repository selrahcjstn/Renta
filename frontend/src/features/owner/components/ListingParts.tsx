import { CalendarOff, Plus, Trash2, X } from 'lucide-react';
import { useId, useState } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { formatDate } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui/Button';
import { blockListingDates, unblockListingDates, type Listing } from '../api/items-api';
import { MAX_CONDITIONS } from '../listing-form';

/** Rental conditions as a short list: add with Enter, remove with the cross. */
export function ConditionsEditor({ value, onChange, error }: { value: string[]; onChange: (next: string[]) => void; error?: string }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const add = () => {
    const text = draft.trim();
    if (!text || value.length >= MAX_CONDITIONS) return;
    onChange([...value, text]);
    setDraft('');
  };
  return (
    <div>
      <label htmlFor={id} className="text-label font-semibold text-ink">
        Rental conditions (optional)
      </label>
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {value.map((condition, index) => (
            <li key={`${condition}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-lavender-light py-1 pl-3 pr-1 text-body text-ink">
              {condition}
              <button
                type="button"
                aria-label={`Remove "${condition}"`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-danger-ink"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          value={draft}
          maxLength={200}
          disabled={value.length >= MAX_CONDITIONS}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={value.length >= MAX_CONDITIONS ? `Up to ${MAX_CONDITIONS} conditions` : 'e.g. Valid ID shown at pickup'}
          className="h-12 min-w-0 flex-1 rounded-md border border-line bg-surface px-4 text-body-lg outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(233,67,75,0.14)] disabled:bg-canvas"
        />
        <Button variant="secondary" size="sm" onClick={add} disabled={!draft.trim() || value.length >= MAX_CONDITIONS} icon={<Plus className="size-4" aria-hidden />}>
          Add
        </Button>
      </div>
      {error ? <p className="mt-1.5 text-caption font-medium text-danger-ink">{error}</p> : <p className="mt-1.5 text-caption text-ink-soft">Shown on the item page so renters know your rules before they ask.</p>}
    </div>
  );
}

const toInputDate = (date: Date) => date.toISOString().slice(0, 10);

/** Dates when the item cannot be rented (PRD ITEM-08). Whole days, in the viewer's timezone. */
export function BlockedDates({ listing, onChange }: { listing: Listing; onChange: (listing: Listing) => void }) {
  const startId = useId();
  const endId = useId();
  const reasonId = useId();
  const [today] = useState(() => toInputDate(new Date()));
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    if (!start || !end) return setError('Choose the first and last day.');
    if (end < start) return setError('The last day must be on or after the first day.');
    setBusy('add');
    setError(null);
    try {
      // From the start of the first day to the end of the last day, local time.
      const startsAt = new Date(`${start}T00:00:00`).toISOString();
      const endsAt = new Date(`${end}T23:59:59`).toISOString();
      onChange(await blockListingDates(listing.id, { startsAt, endsAt, reason: reason.trim() || null }));
      setStart('');
      setEnd('');
      setReason('');
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(null);
    }
  }

  async function remove(blockId: string) {
    setBusy(blockId);
    setError(null);
    try {
      onChange(await unblockListingDates(listing.id, blockId));
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(null);
    }
  }

  const field = 'h-12 w-full rounded-md border border-line bg-surface px-3 text-body-lg outline-none focus:border-primary';
  return (
    <div className="flex flex-col gap-4">
      {listing.blockedPeriods.length === 0 ? (
        <p className="rounded-lg bg-canvas px-4 py-3 text-body text-ink-soft">No blocked dates. The item can be requested any day it's published.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {listing.blockedPeriods.map((block) => (
            <li key={block.id} className="flex items-center gap-3 px-4 py-3">
              <CalendarOff className="size-4.5 shrink-0 text-warning" aria-hidden />
              <span className="flex-1">
                <span className="block text-body font-semibold text-ink">
                  {formatDate(block.startsAt)} – {formatDate(block.endsAt)}
                </span>
                {block.reason && <span className="text-caption text-ink-soft">{block.reason}</span>}
              </span>
              <Button variant="ghost" size="sm" loading={busy === block.id} onClick={() => void remove(block.id)} icon={<Trash2 className="size-4" aria-hidden />}>
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 rounded-xl bg-canvas p-4 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end">
        <div>
          <label htmlFor={startId} className="text-caption font-semibold text-ink">First day</label>
          <input id={startId} type="date" min={today} value={start} onChange={(e) => setStart(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor={endId} className="text-caption font-semibold text-ink">Last day</label>
          <input id={endId} type="date" min={start || today} value={end} onChange={(e) => setEnd(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor={reasonId} className="text-caption font-semibold text-ink">Reason (optional, only you see it)</label>
          <input id={reasonId} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Repairs" className={field} />
        </div>
        <Button variant="secondary" onClick={() => void add()} loading={busy === 'add'} icon={<Plus className="size-4" aria-hidden />}>
          Block
        </Button>
      </div>
      {error && <p role="alert" className="text-caption font-medium text-danger-ink">{error}</p>}
    </div>
  );
}
