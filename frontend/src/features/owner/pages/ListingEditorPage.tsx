import { Archive, ArchiveRestore, Ban, CheckCircle2, Eye, EyeOff, Rocket, Save } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { formatPeso, formatRate } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import type { Item } from '../../../shared/types';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { ErrorState } from '../../../shared/ui/States';
import { TextArea } from '../../../shared/ui/TextArea';
import { TextField } from '../../../shared/ui/TextField';
import { useToast } from '../../../shared/ui/Toast';
import { FormAlert } from '../../auth/components/FormAlert';
import { useCategories } from '../../catalog/api/categories';
import { ItemCard } from '../../catalog/components/ItemCard';
import { createListing, setListingStatus, updateListing, useMyItem, useStoreListing, type Listing, type ListingStatus } from '../api/items-api';
import { useMyShop } from '../api/shop-api';
import { BlockedDates, ConditionsEditor } from '../components/ListingParts';
import { ListingStatusChip } from '../components/ListingStatusChip';
import { PhotoManager } from '../components/PhotoManager';
import { RATE_UNITS, emptyListing, formToListingInput, listingToForm, validateListing, type ListingErrors, type ListingForm } from '../listing-form';
import { MONEY_RULE } from '../../../shared/lib/money';

/** Create or edit a listing (design.md 12.12): one page of sections with a live preview before publishing. */
export function ListingEditorPage() {
  const { id } = useParams();
  const shop = useMyShop();
  const listing = useMyItem(id);
  if (shop.isPending || (id && listing.isPending)) return <PageLoader />;
  if (shop.isError || listing.isError) return <ErrorState onRetry={() => void (shop.isError ? shop.refetch() : listing.refetch())} />;
  if (!shop.data) return <Navigate to={paths.openShop} replace />;
  return <Editor key={id ?? 'new'} listing={listing.data ?? null} shopName={shop.data.name} />;
}

function Editor({ listing, shopName }: { listing: Listing | null; shopName: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const store = useStoreListing();
  const categories = useCategories();
  const [form, setForm] = useState<ListingForm>(() => (listing ? listingToForm(listing) : emptyListing()));
  const [errors, setErrors] = useState<ListingErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const saved = listing ? JSON.stringify(formToListingInput(listingToForm(listing))) : null;
  const dirty = JSON.stringify(formToListingInput(form)) !== saved;

  const set = <K extends keyof ListingForm>(field: K, value: ListingForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  async function save(publish: boolean) {
    const found = validateListing(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return setFormError('Some details need a fix first.');
    setBusy(publish ? 'publish' : 'save');
    setFormError(null);
    try {
      const input = formToListingInput(form);
      if (!listing) {
        const created = await createListing({ ...input, status: publish ? 'active' : 'draft' });
        store(created);
        toast.show(publish ? 'Published! Add photos so renters can see it.' : 'Draft saved. Add photos next.');
        void navigate(paths.editListing(created.id), { replace: true });
        return;
      }
      let updated = dirty ? await updateListing(listing.id, input) : listing;
      if (publish && updated.status !== 'active') updated = await setListingStatus(listing.id, 'active');
      store(updated);
      toast.show(publish ? 'Your item is live.' : 'Changes saved.');
    } catch (e) {
      const parsed = parseApiError(e);
      setErrors(parsed.fieldErrors as ListingErrors);
      setFormError(parsed.message);
    } finally {
      setBusy(null);
    }
  }

  async function changeStatus(status: Exclude<ListingStatus, 'hidden'>, message: string) {
    if (!listing) return;
    setBusy(status);
    setFormError(null);
    try {
      store(await setListingStatus(listing.id, status));
      toast.show(message);
    } catch (e) {
      setFormError(parseApiError(e).message);
    } finally {
      setBusy(null);
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(false);
  };
  const status = listing?.status ?? 'draft';
  const category = categories.data?.find((c) => c.id === form.categoryId);
  const previewRate = MONEY_RULE.test(form.rentalRate.trim()) ? form.rentalRate.trim() : '0';
  const preview: Item = {
    id: listing?.id ?? 'preview',
    shopId: '',
    categorySlug: category?.slug ?? 'other',
    name: form.name.trim() || 'Your item name',
    description: '',
    rate: previewRate,
    rateUnit: form.rateUnit,
    status: 'active',
    conditions: [],
    deposit: null,
    createdAt: '',
  };

  return (
    <form noValidate onSubmit={submit} className="page pb-32 pt-5 md:pt-8">
      <div className="flex flex-wrap items-center gap-3">
        <BackButton fallback={paths.owner} />
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold uppercase tracking-[0.12em] text-primary-dark">{shopName}</p>
          <h1 className="truncate text-h3 font-bold tracking-tight">{listing ? 'Edit item' : 'Add an item'}</h1>
        </div>
        {listing && <ListingStatusChip status={status} />}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-5">
          {formError && <FormAlert>{formError}</FormAlert>}
          {status === 'hidden' && <FormAlert>A moderator hid this listing. You can still edit it, but only support can make it visible again.</FormAlert>}

          <Card title="Details">
            <div className="flex flex-col gap-5">
              <TextField label="Item name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} maxLength={150} placeholder="e.g. Canon EOS 250D with 18–55mm lens" />
              <CategorySelect value={form.categoryId} onChange={(v) => set('categoryId', v)} error={errors.categoryId} options={categories.data ?? []} loading={categories.isPending} failed={categories.isError} />
              <TextArea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} error={errors.description} maxChars={5000} rows={5} placeholder="What's included, its condition, anything renters should know." />
            </div>
          </Card>

          <Card title="Price" description="Shown as an estimate. You agree on the final amount and collect payment directly; Renta never handles money.">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <MoneyField label="Rental rate" value={form.rentalRate} onChange={(v) => set('rentalRate', v)} error={errors.rentalRate} />
              <div className="flex flex-col gap-1.5">
                <span className="text-label font-semibold text-ink" id="unit-label">Rate unit</span>
                <div role="radiogroup" aria-labelledby="unit-label" className="flex h-13 gap-1 rounded-md border border-line bg-canvas p-1">
                  {RATE_UNITS.map((unit) => (
                    <button
                      key={unit.value}
                      type="button"
                      role="radio"
                      aria-checked={form.rateUnit === unit.value}
                      onClick={() => set('rateUnit', unit.value)}
                      className={form.rateUnit === unit.value ? 'rounded-sm bg-white px-3 text-label font-bold text-primary-dark shadow-card' : 'rounded-sm px-3 text-label font-semibold text-ink-soft hover:text-ink'}
                    >
                      {unit.label.replace('per ', '/ ')}
                    </button>
                  ))}
                </div>
              </div>
              <MoneyField label="Deposit (optional)" value={form.depositAmount} onChange={(v) => set('depositAmount', v)} error={errors.depositAmount} hint="Paid to you directly and returned on your terms." />
              <span />
              <TextArea label="Deposit and other terms (optional)" className="sm:col-span-2" value={form.depositTerms} onChange={(e) => set('depositTerms', e.target.value)} error={errors.depositTerms} maxChars={1000} rows={2} placeholder="e.g. Deposit returned the same day the item comes back in good condition." />
            </div>
          </Card>

          <Card title="Conditions">
            <ConditionsEditor value={form.conditions} onChange={(v) => set('conditions', v)} error={errors.conditions} />
          </Card>

          <Card title="Photos">
            {listing ? <PhotoManager listing={listing} onChange={store} /> : <SaveFirst>Save the item as a draft first, then add up to 8 photos.</SaveFirst>}
          </Card>

          <Card title="Blocked dates" description="Days the item can't be rented, such as repairs or your own use.">
            {listing ? <BlockedDates listing={listing} onChange={store} /> : <SaveFirst>Save the item first to block dates.</SaveFirst>}
          </Card>

          {listing && listing.status !== 'hidden' && (
            <Card title="Visibility">
              <div className="flex flex-wrap gap-2">
                {status === 'active' && (
                  <>
                    <Button variant="secondary" size="sm" className="rounded-full" loading={busy === 'unavailable'} icon={<Ban className="size-4" aria-hidden />} onClick={() => void changeStatus('unavailable', 'Marked unavailable. Renters still see it, but can’t request it.')}>
                      Mark unavailable
                    </Button>
                    <Button variant="secondary" size="sm" className="rounded-full" loading={busy === 'draft'} icon={<EyeOff className="size-4" aria-hidden />} onClick={() => void changeStatus('draft', 'Unpublished. It’s a draft again.')}>
                      Unpublish
                    </Button>
                  </>
                )}
                {status === 'unavailable' && (
                  <Button variant="secondary" size="sm" className="rounded-full" loading={busy === 'active'} icon={<CheckCircle2 className="size-4" aria-hidden />} onClick={() => void changeStatus('active', 'Available again.')}>
                    Mark available
                  </Button>
                )}
                {status !== 'archived' ? (
                  <Button variant="danger" size="sm" className="rounded-full" loading={busy === 'archived'} icon={<Archive className="size-4" aria-hidden />} onClick={() => void changeStatus('archived', 'Archived. It’s hidden but kept for your records.')}>
                    Archive
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" className="rounded-full" loading={busy === 'draft'} icon={<ArchiveRestore className="size-4" aria-hidden />} onClick={() => void changeStatus('draft', 'Restored as a draft.')}>
                    Restore as draft
                  </Button>
                )}
              </div>
              <p className="mt-3 text-caption text-ink-soft">Archived items are kept, never deleted, so past rentals still show what was rented.</p>
            </Card>
          )}
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <p className="mb-2 inline-flex items-center gap-1.5 text-label font-semibold text-ink-soft">
            <Eye className="size-4" aria-hidden /> Preview
          </p>
          {/* A picture of the card renters will see, not a link. */}
          <div inert>
            <ItemCard item={preview} shop={{ name: shopName }} photoUrl={listing?.images[0]?.thumbnailUrl} />
          </div>
          <div className="mt-3 rounded-xl bg-canvas p-4 text-body">
            <p className="tabular font-semibold text-ink">{preview.rate === '0' ? 'Set a rate' : formatRate(preview.rate, preview.rateUnit)}</p>
            {form.depositAmount.trim() && MONEY_RULE.test(form.depositAmount.trim()) && (
              <p className="tabular text-ink-soft">Deposit {formatPeso(form.depositAmount.trim())}</p>
            )}
            <p className="mt-1 text-caption text-ink-muted">{listing?.images.length ? `${listing.images.length} photo${listing.images.length === 1 ? '' : 's'}` : 'No photos yet: renters see a placeholder.'}</p>
          </div>
        </aside>
      </div>

      <div className="glass-panel fixed inset-x-3 bottom-24 z-30 mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl p-3 md:bottom-6">
        <span className="pl-2 text-caption font-medium text-ink-soft">{!listing ? 'Not saved yet.' : dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
        <span className="flex gap-2">
          <Button type="submit" variant="secondary" loading={busy === 'save'} disabled={!!listing && !dirty} icon={<Save className="size-4" aria-hidden />} className="rounded-full">
            {!listing || status === 'draft' ? 'Save draft' : 'Save changes'}
          </Button>
          {status !== 'active' && status !== 'hidden' && status !== 'archived' && (
            <Button loading={busy === 'publish'} onClick={() => void save(true)} icon={<Rocket className="size-4" aria-hidden />} className="rounded-full px-5">
              Publish
            </Button>
          )}
        </span>
      </div>
    </form>
  );
}

function SaveFirst({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line bg-canvas px-4 py-6 text-center text-body text-ink-soft">{children}</p>;
}

function MoneyField({ label, value, onChange, error, hint }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string }) {
  return (
    <div className="relative">
      <TextField
        label={label}
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
        error={error}
        hint={hint}
        placeholder="0"
        className="[&_input]:pl-9 [&_input]:tabular-nums"
      />
      <span aria-hidden className="pointer-events-none absolute left-4 top-[38px] text-body-lg font-semibold text-ink-soft">₱</span>
    </div>
  );
}

function CategorySelect({ value, onChange, error, options, loading, failed }: { value: string; onChange: (v: string) => void; error?: string; options: { id: string; name: string }[]; loading: boolean; failed: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="category" className="text-label font-semibold text-ink">
        Category
      </label>
      <select
        id="category"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        disabled={loading || failed}
        className={`h-13 rounded-md border bg-surface px-4 text-body-lg text-ink outline-none focus:border-primary ${error ? 'border-danger' : 'border-line'}`}
      >
        <option value="">{loading ? 'Loading categories…' : failed ? "Couldn't load categories" : 'Choose a category'}</option>
        {options.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      {error && <p className="text-caption font-medium text-danger-ink">{error}</p>}
    </div>
  );
}
