import { Camera, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { paths } from '../../../shared/routing/paths';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { ErrorState } from '../../../shared/ui/States';
import { useToast } from '../../../shared/ui/Toast';
import { FormAlert } from '../../auth/components/FormAlert';
import { removeShopLogo, updateShop, uploadShopLogo, useMyShop, useSetMyShop, type MyShop } from '../api/shop-api';
import { ShopBadge } from '../components/ShopBadge';
import { AboutFields, ContactFields, LocationFields } from '../components/ShopFields';
import { formToInput, shopToForm, validateShop, type ShopErrors, type ShopField, type ShopForm } from '../shop-form';

/** Edit shop profile (PRD SHOP-05): every section on one page with one save. */
export function EditShopPage() {
  const myShop = useMyShop();
  if (myShop.isPending) return <PageLoader />;
  if (myShop.isError) return <ErrorState onRetry={() => void myShop.refetch()} />;
  if (!myShop.data) return <Navigate to={paths.openShop} replace />;
  return <EditShop key={myShop.data.id} shop={myShop.data} />;
}

function EditShop({ shop }: { shop: MyShop }) {
  const toast = useToast();
  const setMyShop = useSetMyShop();
  const [form, setForm] = useState<ShopForm>(() => shopToForm(shop));
  const [errors, setErrors] = useState<ShopErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(formToInput(form)) !== JSON.stringify(formToInput(shopToForm(shop)));

  const set = <K extends ShopField>(field: K, value: ShopForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    const found = validateShop(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return setFormError('Some details need a fix before saving.');
    setBusy(true);
    setFormError(null);
    try {
      setMyShop(await updateShop(formToInput(form)));
      toast.show('Shop details saved.');
    } catch (e) {
      setFormError(parseApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={save} className="page max-w-3xl pb-28 pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={paths.owner} />
        <h1 className="text-h3 font-bold tracking-tight">Edit shop</h1>
      </div>

      <div className="mt-6 flex flex-col gap-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        <Card title="Logo">
          <LogoEditor shop={shop} onChange={setMyShop} />
        </Card>
        <Card title="About your shop">
          <AboutFields form={form} errors={errors} set={set} />
        </Card>
        <Card title="Contact and hours">
          <ContactFields form={form} errors={errors} set={set} />
        </Card>
        <Card title="Location">
          <LocationFields form={form} errors={errors} set={set} />
        </Card>
      </div>

      <div className="glass-panel fixed inset-x-3 bottom-24 z-30 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-xl p-3 md:bottom-6">
        <span className="pl-2 text-caption font-medium text-ink-soft">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
        <Button type="submit" loading={busy} disabled={!dirty} className="rounded-full px-6">
          Save changes
        </Button>
      </div>
    </form>
  );
}

function LogoEditor({ shop, onChange }: { shop: MyShop; onChange: (shop: MyShop) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<MyShop>, done: string) {
    setBusy(true);
    setError(null);
    try {
      onChange(await action());
      toast.show(done);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <ShopBadge name={shop.name} logoUrl={shop.logoUrl} className="size-20 rounded-2xl text-h3 shadow-card" />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" className="rounded-full" loading={busy} icon={<Camera className="size-4 text-primary" aria-hidden />} onClick={() => input.current?.click()}>
          {shop.logoUrl ? 'Change logo' : 'Upload logo'}
        </Button>
        {shop.logoUrl && (
          <Button variant="ghost" size="sm" disabled={busy} icon={<Trash2 className="size-4" aria-hidden />} onClick={() => void run(removeShopLogo, 'Logo removed.')}>
            Remove
          </Button>
        )}
      </div>
      <p className="w-full text-caption text-ink-soft">A square JPEG, PNG or WebP, up to 5 MB.</p>
      {error && <p role="alert" className="w-full text-caption font-medium text-danger-ink">{error}</p>}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          if (file.size > 5 * 1024 * 1024) return setError('Photos must be 5 MB or smaller.');
          void run(() => uploadShopLogo(file), 'Logo updated.');
        }}
      />
    </div>
  );
}
