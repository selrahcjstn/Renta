import { ArrowLeft, ArrowRight, Check, Clock, Mail, MapPin, Phone, Store } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { PipMascot, type PipPose } from '../../../shared/brand/PipMascot';
import { api } from '../../../shared/api/client';
import { parseApiError } from '../../../shared/api/errors';
import type { SessionUser } from '../../../shared/api/types';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { useToast } from '../../../shared/ui/Toast';
import { FormAlert } from '../../auth/components/FormAlert';
import { useAuth } from '../../auth/context/useAuth';
import { createShop, useMyShop, useSetMyShop } from '../api/shop-api';
import { AboutFields, ContactFields, LocationFields } from '../components/ShopFields';
import { STEPS, emptyShopForm, formToInput, validateShop, type ShopErrors, type ShopField, type ShopForm } from '../shop-form';

const POSES: PipPose[] = ['thinking', 'default', 'discovering', 'excited'];
const HELP = [
  'Pick a clear name renters will recognise. You can change everything later.',
  'Add a way to reach you, or keep it to Renta messages only.',
  'Search your address or drag the pin onto your shop.',
  'Check the details, then open your shop.',
];

/** "Open your shop" (PRD 4.2 steps 2–3, SHOP-01..04). Step-based on every screen size. */
export function OpenShopPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const myShop = useMyShop();
  const setMyShop = useSetMyShop();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ShopForm>(() => emptyShopForm(auth.status === 'authenticated' ? auth.user.email : ''));
  const [errors, setErrors] = useState<ShopErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (myShop.isPending) return <PageLoader />;
  if (myShop.data) return <Navigate to={paths.owner} replace />;

  const set = <K extends ShopField>(field: K, value: ShopForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };
  const current = STEPS[step]!;
  const last = step === STEPS.length - 1;

  async function next(event: FormEvent) {
    event.preventDefault();
    if (!last) {
      const found = validateShop(form, current.fields);
      setErrors(found);
      if (Object.keys(found).length === 0) setStep(step + 1);
      return;
    }
    const all = validateShop(form);
    if (Object.keys(all).length > 0) {
      setErrors(all);
      setStep(STEPS.findIndex((s) => (s.fields as readonly string[]).some((f) => f in all)));
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const shop = await createShop(formToInput(form));
      setMyShop(shop);
      // The account is an owner now; refresh it so the app shows owner tools.
      if (auth.status === 'authenticated') auth.setUser((await api.get<SessionUser>('/auth/me')).data);
      toast.show('Your shop is open! Add your first item next.');
      void navigate(paths.owner, { replace: true });
    } catch (e) {
      setFormError(parseApiError(e).message);
      setBusy(false);
    }
  }

  return (
    <div className="page max-w-5xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback={paths.profile} />
        <div>
          <p className="text-caption font-semibold uppercase tracking-[0.12em] text-primary-dark">Open your shop</p>
          <h1 className="text-h3 font-bold tracking-tight">{current.title}</h1>
        </div>
      </div>

      <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s.id} aria-current={i === step ? 'step' : undefined}>
            <span className={cx('block h-1.5 rounded-full transition-colors duration-300', i <= step ? 'bg-primary' : 'bg-line')} />
            <span className={cx('mt-2 hidden text-caption font-semibold sm:block', i === step ? 'text-ink' : 'text-ink-muted')}>
              {i < step && <Check className="mr-1 inline size-3.5 text-success" aria-hidden />}
              {s.title}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <form noValidate onSubmit={next} className="surface-card flex flex-col gap-6 p-5 sm:p-6">
          {formError && <FormAlert>{formError}</FormAlert>}
          <div key={step} className="animate-rise">
            {step === 0 && <AboutFields form={form} errors={errors} set={set} />}
            {step === 1 && <ContactFields form={form} errors={errors} set={set} />}
            {step === 2 && <LocationFields form={form} errors={errors} set={set} />}
            {step === 3 && <Review form={form} onEdit={setStep} />}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
            {step > 0 ? (
              <Button variant="ghost" icon={<ArrowLeft className="size-4" aria-hidden />} onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={busy} className="rounded-full px-6">
              {last ? 'Open my shop' : 'Continue'}
              {!busy && (last ? <Store className="size-5" aria-hidden /> : <ArrowRight className="size-5" aria-hidden />)}
            </Button>
          </div>
        </form>

        <aside className="clay-panel hidden h-fit flex-col items-center rounded-2xl p-6 text-center lg:flex">
          <PipMascot key={POSES[step]} pose={POSES[step]!} className="w-40 animate-pop" />
          <p className="mt-3 text-body text-ink">{HELP[step]}</p>
        </aside>
      </div>
    </div>
  );
}

function Review({ form, onEdit }: { form: ShopForm; onEdit: (step: number) => void }) {
  const input = formToInput(form);
  const area = [input.location.barangay, input.location.city, input.location.province].filter(Boolean).join(', ');
  const rows = [
    { step: 0, icon: Store, label: 'Shop', value: `${input.name} · ${input.providerType === 'business' ? 'Rental business' : 'Individual owner'}` },
    { step: 1, icon: Mail, label: 'Email', value: input.contactEmail ?? 'Messages only' },
    { step: 1, icon: Phone, label: 'Phone', value: input.contactPhone ?? 'Not shown' },
    { step: 1, icon: Clock, label: 'Hours', value: input.operatingHours ?? 'Not set' },
    { step: 2, icon: MapPin, label: 'Location', value: `${input.location.addressLine}, ${area}` },
  ];
  return (
    <div className="flex flex-col gap-4">
      {input.description && <p className="rounded-lg bg-canvas p-4 text-body-lg text-ink-soft">{input.description}</p>}
      <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line">
        {rows.map(({ step, icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3 px-4 py-3">
            <Icon className="size-4.5 shrink-0 text-ink-soft" aria-hidden />
            <dt className="w-20 shrink-0 text-caption font-semibold text-ink-soft">{label}</dt>
            <dd className="min-w-0 flex-1 truncate text-body text-ink">{value}</dd>
            <button type="button" onClick={() => onEdit(step)} className="min-h-9 rounded-full px-3 text-caption font-semibold text-primary-dark hover:bg-primary-tint">
              Edit
            </button>
          </div>
        ))}
      </dl>
      <p className="text-caption text-ink-soft">
        Renta connects you with renters. You arrange payment and handover directly with them; Renta never collects money.
      </p>
    </div>
  );
}
