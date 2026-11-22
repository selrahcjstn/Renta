import { CheckCircle2, Circle, FileSignature, PenLine } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { parseApiError } from '../../../shared/api/errors';
import { formatDateTime, formatPeso, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { Sheet } from '../../../shared/ui/Sheet';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { TextArea } from '../../../shared/ui/TextArea';
import { TextField } from '../../../shared/ui/TextField';
import { useToast } from '../../../shared/ui/Toast';
import { RATE_UNITS } from '../../owner/listing-form';
import { NOTE_MAX, TERMS_MAX, agreementToForm, formToProposal, validateAgreement, type AgreementErrors, type AgreementForm, type NoteField } from '../agreement';
import { useAcknowledgeAgreement, useAgreement, useReviseAgreement, type Agreement, type AgreementVersion } from '../api/requests-api';

const NOTE_LABEL: Record<NoteField, string> = {
  meetingArrangement: 'Pickup / meeting',
  returnArrangement: 'Return',
  depositTerms: 'Deposit',
  conditionNotes: 'Item condition',
  terms: 'Other terms',
};

interface Names {
  renter: string;
  owner: string;
}

/**
 * The rental agreement on a solid, document-like card (design.md 12.9, PRD 5.8): the current
 * version, who agreed and when, a way to agree or propose changes, and earlier versions.
 */
export function AgreementSection({ requestId, names }: { requestId: string; names: Names }) {
  const agreement = useAgreement(requestId, true);
  if (agreement.isPending) return <Skeleton className="h-72" />;
  if (agreement.isError) return <ErrorState description="We couldn't load the agreement." onRetry={() => void agreement.refetch()} />;
  return <AgreementCard requestId={requestId} agreement={agreement.data} names={names} />;
}

function AgreementCard({ requestId, agreement, names }: { requestId: string; agreement: Agreement; names: Names }) {
  const toast = useToast();
  const acknowledge = useAcknowledgeAgreement(requestId);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const v = agreement.current;
  const mineAt = agreement.role === 'renter' ? v.renterAckAt : v.ownerAckAt;
  const otherName = agreement.role === 'renter' ? names.owner : names.renter;

  const agree = async () => {
    setError(null);
    try {
      const next = await acknowledge.mutateAsync(v.version);
      toast.show(next.confirmed ? 'Agreement confirmed by both of you.' : `You agreed to version ${v.version}. Waiting for ${otherName}.`);
    } catch (e) {
      setError(parseApiError(e).message);
    }
  };

  return (
    <section aria-labelledby="agreement-title" className="surface-card overflow-hidden">
      <header className="flex items-center gap-3 border-b border-line bg-lavender-light px-5 py-4">
        <FileSignature className="size-6 shrink-0 text-agreement-ink" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="agreement-title" className="text-h4 font-semibold">
            Rental agreement
          </h2>
          <p className="text-caption text-ink-soft">
            Version {v.version} · {v.proposedBy === 'system' ? 'drafted from the request' : `proposed by ${v.proposedBy === agreement.role ? 'you' : otherName}`}
          </p>
        </div>
        <StatusBadge agreement={agreement} />
      </header>

      <VersionDetails version={v} />

      <div className="border-t border-line px-5 py-4">
        <h3 className="text-label font-semibold text-ink-soft">Agreed by</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          <AckRow name={agreement.role === 'renter' ? 'You' : names.renter} at={v.renterAckAt} />
          <AckRow name={agreement.role === 'owner' ? 'You' : names.owner} at={v.ownerAckAt} />
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-line px-5 py-4">
        <PaymentNotice>Renta records these details only. Payment, the deposit and the handover happen directly between you and the other party.</PaymentNotice>
        {error && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
            {error}
          </p>
        )}
        {agreement.canRevise && (
          <div className="flex flex-wrap gap-3">
            {!mineAt && (
              <Button className="flex-1" loading={acknowledge.isPending} icon={<CheckCircle2 className="size-5" aria-hidden />} onClick={() => void agree()}>
                I agree to version {v.version}
              </Button>
            )}
            <Button variant="secondary" className="flex-1" icon={<PenLine className="size-5" aria-hidden />} onClick={() => setEditing(true)}>
              Propose changes
            </Button>
          </div>
        )}
      </div>

      {agreement.history.length > 0 && (
        <details className="group border-t border-line px-5 py-4">
          <summary className="cursor-pointer text-label font-semibold text-ink-soft hover:text-ink">Earlier versions ({agreement.history.length})</summary>
          <ol className="mt-3 flex flex-col gap-3">
            {agreement.history.map((old) => (
              <li key={old.version} className="rounded-md border border-line bg-canvas p-3 text-caption text-ink-soft">
                <p className="font-semibold text-ink">
                  Version {old.version} · {formatDateTime(old.startsAt)} – {formatDateTime(old.endsAt)} · {formatRate(old.rentalRate, old.rateUnit)}
                </p>
                <p>
                  {names.renter}: {old.renterAckAt ? `agreed ${formatDateTime(old.renterAckAt)}` : 'did not agree'} · {names.owner}:{' '}
                  {old.ownerAckAt ? `agreed ${formatDateTime(old.ownerAckAt)}` : 'did not agree'}
                </p>
              </li>
            ))}
          </ol>
        </details>
      )}

      <Sheet open={editing} title="Propose changes" onClose={() => setEditing(false)}>
        {editing && (
          <AgreementEditor
            requestId={requestId}
            version={v}
            onDone={() => {
              setEditing(false);
              toast.show(`Version ${v.version + 1} proposed. Both of you need to agree to it.`);
            }}
          />
        )}
      </Sheet>
    </section>
  );
}

function StatusBadge({ agreement }: { agreement: Agreement }) {
  const v = agreement.current;
  const mine = agreement.role === 'renter' ? v.renterAckAt : v.ownerAckAt;
  const [label, tone] =
    agreement.status === 'CANCELLED'
      ? ['Cancelled', 'bg-danger-tint text-danger-ink']
      : agreement.confirmed
        ? ['Confirmed', 'bg-success-tint text-success-ink']
        : mine
          ? ['Waiting for the other side', 'bg-warning-tint text-warning-ink']
          : ['Needs your agreement', 'bg-info-tint text-info-ink'];
  return <span className={cx('shrink-0 rounded-full px-2.5 py-1 text-caption font-semibold', tone)}>{label}</span>;
}

function AckRow({ name, at }: { name: string; at: string | null }) {
  return (
    <li className="flex items-center gap-2 text-body">
      {at ? <CheckCircle2 className="size-4.5 text-success" aria-hidden /> : <Circle className="size-4.5 text-ink-muted" aria-hidden />}
      <span className="font-semibold">{name}</span>
      <span className="tabular text-caption text-ink-soft">{at ? `agreed ${formatDateTime(at)}` : 'not yet'}</span>
    </li>
  );
}

function VersionDetails({ version: v }: { version: AgreementVersion }) {
  const rows: [string, string | null][] = [
    ['Pickup', formatDateTime(v.startsAt)],
    ['Return', formatDateTime(v.endsAt)],
    ['Rate', formatRate(v.rentalRate, v.rateUnit)],
    ['Estimated total', `${formatPeso(v.estimatedTotal)} (${v.units} ${v.rateUnit}${v.units === 1 ? '' : 's'})`],
    ...(Object.keys(NOTE_LABEL) as NoteField[]).map((field): [string, string | null] => [NOTE_LABEL[field], v[field]]),
  ];
  return (
    <dl className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className={cx(value && value.length > 60 && 'sm:col-span-2')}>
          <dt className="text-caption text-ink-soft">{label}</dt>
          <dd className={cx('tabular whitespace-pre-line text-body', value ? 'font-semibold text-ink' : 'text-ink-muted')}>{value ?? 'Not set'}</dd>
        </div>
      ))}
    </dl>
  );
}

function AgreementEditor({ requestId, version, onDone }: { requestId: string; version: AgreementVersion; onDone: () => void }) {
  const revise = useReviseAgreement(requestId);
  const unitId = useId();
  const [form, setForm] = useState<AgreementForm>(() => agreementToForm(version));
  const [errors, setErrors] = useState<AgreementErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const set = (key: keyof AgreementForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateAgreement(form);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    try {
      await revise.mutateAsync(formToProposal(form));
      onDone();
    } catch (e) {
      setFormError(parseApiError(e).message);
    }
  }

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <p className="text-body text-ink-soft">Your changes become version {version.version + 1}. Both of you then agree to it again; earlier versions stay on record.</p>
      {formError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
          {formError}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Pickup" type="datetime-local" value={form.start} error={errors.start} onChange={(e) => set('start')(e.target.value)} />
        <TextField label="Return" type="datetime-local" value={form.end} min={form.start} error={errors.end} onChange={(e) => set('end')(e.target.value)} />
        <TextField label="Rate (₱)" inputMode="decimal" value={form.rate} error={errors.rate} onChange={(e) => set('rate')(e.target.value)} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={unitId} className="text-label font-semibold text-ink">
            Rate unit
          </label>
          <select id={unitId} value={form.unit} onChange={(e) => set('unit')(e.target.value)} className="h-13 rounded-md border border-line bg-surface px-4 text-body-lg text-ink outline-none focus:border-primary">
            {RATE_UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {(Object.keys(NOTE_LABEL) as NoteField[]).map((field) => (
        <TextArea
          key={field}
          label={NOTE_LABEL[field]}
          rows={field === 'terms' ? 4 : 2}
          maxChars={field === 'terms' ? TERMS_MAX : NOTE_MAX}
          value={form[field]}
          error={errors[field]}
          onChange={(e) => set(field)(e.target.value)}
        />
      ))}
      <Button type="submit" block loading={revise.isPending}>
        Propose version {version.version + 1}
      </Button>
    </form>
  );
}
