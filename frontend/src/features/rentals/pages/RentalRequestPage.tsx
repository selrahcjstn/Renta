import { CalendarRange, Send } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { formatPeso, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import type { RateUnit } from '../../../shared/types';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { EmptyState, ErrorState } from '../../../shared/ui/States';
import { useToast } from '../../../shared/ui/Toast';
import { useAuth } from '../../auth/context/useAuth';
import { getItem, getShop } from '../../catalog/catalog';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { usePublicListing } from '../../owner/api/items-api';
import { useMyShop } from '../../owner/api/shop-api';
import { useCreateRequest } from '../api/requests-api';
import { MESSAGE_MAX, requestEstimate, toLocalInput, validateRequest, type RequestErrors, type RequestInput } from '../request';

const tomorrowAt10 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d;
};

interface RequestItem {
  id: string;
  name: string;
  shopName: string;
  rate: string;
  rateUnit: RateUnit;
  categorySlug: string;
  photoUrl: string | null;
}

/** Rental request (design.md 12.8, PRD RENT-01..03). Real listings go to the API; sample items only show the form. */
export function RentalRequestPage() {
  const { id = '' } = useParams();
  return getItem(id) ? <SampleRequest id={id} /> : <LiveRequest id={id} />;
}

function LiveRequest({ id }: { id: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const auth = useAuth();
  const listing = usePublicListing(id);
  const myShop = useMyShop(auth.status === 'authenticated');
  const create = useCreateRequest();

  if (listing.isPending) return <PageLoader />;
  if (listing.isError) return <ErrorState onRetry={() => void listing.refetch()} />;
  const item = listing.data;
  if (!item?.shop) return <NotFoundPage />;
  if (myShop.data?.id === item.shopId) {
    return <Unavailable id={item.id} title="This is your own item." description="Renters can request it from its page." />;
  }
  if (item.status !== 'active') {
    return <Unavailable id={item.id} title="This item isn't taking requests right now." description="Check back later or find something similar nearby." />;
  }

  return (
    <RequestForm
      item={{
        id: item.id,
        name: item.name,
        shopName: item.shop.name,
        rate: item.rentalRate,
        rateUnit: item.rateUnit,
        categorySlug: item.category.slug,
        photoUrl: item.images[0]?.url ?? null,
      }}
      onSend={async (input) => {
        const request = await create.mutateAsync({
          itemId: item.id,
          startsAt: new Date(input.start).toISOString(),
          endsAt: new Date(input.end).toISOString(),
          message: input.message.trim() || null,
        });
        toast.show('Request sent. The owner will review it soon.');
        void navigate(paths.rental(request.id));
      }}
    />
  );
}

function SampleRequest({ id }: { id: string }) {
  const toast = useToast();
  const item = getItem(id);
  const shop = item && getShop(item.shopId);
  if (!item || !shop || item.status !== 'active') return <NotFoundPage />;
  return (
    <RequestForm
      item={{ id: item.id, name: item.name, shopName: shop.name, rate: item.rate, rateUnit: item.rateUnit, categorySlug: item.categorySlug, photoUrl: null }}
      onSend={async () => toast.show('This is a sample item. Requests can be sent to real listings.')}
    />
  );
}

function Unavailable({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <div className="page max-w-2xl pt-5 md:pt-8">
      <EmptyState
        headingLevel={1}
        pose="waiting"
        title={title}
        description={description}
        action={
          <ButtonLink to={paths.item(id)} variant="secondary">
            Back to the item
          </ButtonLink>
        }
      />
    </div>
  );
}

/** Server field names, mapped onto the form's fields. */
const FIELD: Record<string, keyof RequestInput> = { startsAt: 'start', endsAt: 'end', message: 'message' };

function RequestForm({ item, onSend }: { item: RequestItem; onSend: (input: RequestInput) => Promise<void> }) {
  const [input, setInput] = useState<RequestInput>(() => {
    const start = tomorrowAt10();
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start: toLocalInput(start), end: toLocalInput(end), message: '' };
  });
  const [errors, setErrors] = useState<RequestErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const estimate = requestEstimate(input, item.rate, item.rateUnit);
  const set = (key: keyof RequestInput) => (value: string) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return; // guards against double submission (PRD 9.3)
    const found = validateRequest(input);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    try {
      await onSend(input);
    } catch (error) {
      const parsed = parseApiError(error);
      const fields: RequestErrors = {};
      for (const [name, text] of Object.entries(parsed.fieldErrors)) {
        const field = FIELD[name];
        if (field) fields[field] = text;
      }
      setErrors(fields);
      setFormError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page max-w-2xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={paths.item(item.id)} />
        <h1 className="text-h3 font-bold tracking-tight">Request to rent</h1>
      </div>

      <div className="surface-card mt-5 flex items-center gap-3 p-3">
        <ItemThumb categorySlug={item.categorySlug} photoUrl={item.photoUrl} className="size-16 shrink-0 rounded-md" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.name}</p>
          <p className="truncate text-caption text-ink-soft">{item.shopName}</p>
          <p className="tabular text-label font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</p>
        </div>
      </div>

      <form noValidate onSubmit={(e) => void submit(e)} className="mt-6 flex flex-col gap-5">
        {formError && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger-tint px-4 py-3 text-body font-medium text-danger-ink">
            {formError}
          </p>
        )}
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
          <h2 id="estimate-title" className="text-label font-semibold text-ink-soft">
            Estimated amount
          </h2>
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
