import { CalendarRange, Send } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatPeso, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button } from '../../../shared/ui/Button';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { useToast } from '../../../shared/ui/Toast';
import { getItem, getShop } from '../../catalog/catalog';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { MESSAGE_MAX, requestEstimate, toLocalInput, validateRequest, type RequestErrors, type RequestInput } from '../request';
import { paths } from '../../../shared/routing/paths';

const tomorrowAt10 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d;
};

/** Rental request (design.md 12.8, PRD RENT-01..03). */
export function RentalRequestPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [input, setInput] = useState<RequestInput>(() => {
    const start = tomorrowAt10();
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start: toLocalInput(start), end: toLocalInput(end), message: '' };
  });
  const [errors, setErrors] = useState<RequestErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const item = getItem(id);
  const shop = item && getShop(item.shopId);
  if (!item || !shop || item.status !== 'active') return <NotFoundPage />;

  const estimate = requestEstimate(input, item.rate, item.rateUnit);
  const set = (key: keyof RequestInput) => (value: string) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return; // guards against double submission (PRD 9.3)
    const found = validateRequest(input);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    // Sample flow until POST /api/rental-requests exists.
    setTimeout(() => {
      toast.show('Request sent! You can follow up in messages.');
      void navigate(paths.rentals);
    }, 700);
  }

  return (
    <div className="page max-w-2xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={paths.item(item.id)} />
        <h1 className="text-h3 font-bold tracking-tight">Request to rent</h1>
      </div>

      <div className="surface-card mt-5 flex items-center gap-3 p-3">
        <ItemThumb categorySlug={item.categorySlug} className="size-16 shrink-0 rounded-md" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.name}</p>
          <p className="truncate text-caption text-ink-soft">{shop.name}</p>
          <p className="tabular text-label font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</p>
        </div>
      </div>

      <form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-5">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 inline-flex items-center gap-2 text-h4 font-semibold">
            <CalendarRange className="size-5 text-primary" aria-hidden /> Rental period
          </legend>
          <Field label="Pickup" error={errors.start}>
            {(props) => <input type="datetime-local" value={input.start} min={toLocalInput(new Date())} onChange={(e) => set('start')(e.target.value)} {...props} />}
          </Field>
          <Field label="Return" error={errors.end}>
            {(props) => <input type="datetime-local" value={input.end} min={input.start} onChange={(e) => set('end')(e.target.value)} {...props} />}
          </Field>
        </fieldset>

        <Field label="Message to the owner (optional)" error={errors.message} hint={`${input.message.length}/${MESSAGE_MAX}`}>
          {(props) => (
            <textarea
              rows={4}
              value={input.message}
              onChange={(e) => set('message')(e.target.value)}
              placeholder="Say hi and share any special requests."
              {...props}
              className={cx(props.className, 'min-h-28 py-3')}
            />
          )}
        </Field>

        <section aria-labelledby="estimate-title" className="clay-panel rounded-xl p-5">
          <h2 id="estimate-title" className="text-label font-semibold text-ink-soft">Estimated amount</h2>
          {estimate ? (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="tabular text-h2 font-bold text-ink">{formatPeso(estimate.total)}</span>
              <span className="tabular text-body text-ink-soft">
                {formatRate(item.rate, item.rateUnit)} × {estimate.units} {item.rateUnit}
                {estimate.units === 1 ? '' : 's'}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-body text-ink-soft">Choose valid dates to see an estimate.</p>
          )}
        </section>

        <PaymentNotice>
          This is an estimate, not a charge. You and the owner agree on the final amount and pay directly. The owner reviews your request before anything is confirmed.
        </PaymentNotice>

        <Button type="submit" block loading={submitting} icon={<Send className="size-5" aria-hidden />}>
          {submitting ? 'Sending request' : 'Send request'}
        </Button>
      </form>
    </div>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (props: {
    id: string;
    className: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}

/** Visible label above, helper or error text below, strong focus ring (design.md 10.11). */
function Field({ label, error, hint, children }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-semibold text-ink">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': describedBy,
        className: cx(
          'min-h-13 w-full rounded-md border bg-surface px-4 text-body-lg text-ink transition-[border-color,box-shadow] outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(233,67,75,0.14)]',
          error ? 'border-danger' : 'border-line',
        ),
      })}
      {error ? (
        <p id={`${id}-error`} className="text-caption font-medium text-danger-ink">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="tabular text-right text-caption text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
