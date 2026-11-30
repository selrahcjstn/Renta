import { ChevronRight, CircleHelp, Heart, KeyRound, LogOut, MapPin, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import googleG from '../../../assets/brand/google-g.svg';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { formatDate } from '../../../shared/lib/format';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { Button } from '../../../shared/ui/Button';
import { useAuth } from '../../auth/context/useAuth';
import { AvatarEditor } from '../components/AvatarEditor';
import { Card } from '../../../shared/ui/Card';
import { DeactivateAccount, DetailsForm, PasswordForm } from '../components/AccountForms';
import { EmailNotifications } from '../components/EmailNotifications';
import { OwnerShortcut } from '../components/OwnerShortcut';
import { AdminShortcut } from '../components/AdminShortcut';
import { NotificationsShortcut } from '../../notifications/components/NotificationsShortcut';

interface Row {
  icon: LucideIcon;
  label: string;
  detail?: string;
}

const ROLE_LABEL = { renter: 'Renter', owner: 'Owner', admin: 'Administrator' } as const;

/** Profile and settings (design.md 12.13, PRD AUTH-04..06). Only reachable when signed in. */
export function ProfilePage() {
  const auth = useAuth();
  const currentPath = useLocation().pathname;
  const { location } = useLocationContext();
  const [signingOut, setSigningOut] = useState(false);
  if (auth.status !== 'authenticated') return null;
  const { user, setUser } = auth;

  const comingSoon: Row[] = [
    { icon: Heart, label: 'Saved items' },
    { icon: MapPin, label: 'Location preferences', detail: location.label },
    { icon: CircleHelp, label: 'Help and reporting' },
  ];

  async function signOut() {
    setSigningOut(true);
    await auth.logout(currentPath); // RequireAuth then sends this sign-in-only page home.
  }

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <section className="relative overflow-hidden rounded-2xl bg-warm p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-lavender/40 blur-3xl" aria-hidden />
        <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
          <AvatarEditor user={user} onChange={setUser} />
          <div className="min-w-0 sm:pr-28">
            <h1 className="truncate text-h2 font-bold tracking-tight">{user.fullName}</h1>
            <p className="truncate text-body-lg text-ink-soft">{user.email}</p>
            <p className="mt-3 inline-flex rounded-full bg-white/80 px-3 py-1 text-caption font-semibold text-ink shadow-[0_1px_2px_rgba(39,36,43,0.06)]">
              {ROLE_LABEL[user.role]} · member since {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
        <PipMascot pose="default" className="absolute -bottom-4 right-3 hidden w-32 sm:block" />
      </section>

      <div className="mt-6 flex flex-col gap-5">
        {user.role === 'admin' && <AdminShortcut />}
        <OwnerShortcut role={user.role} />
        <NotificationsShortcut />

        <Card title="Personal details">
          <DetailsForm key={`${user.fullName}|${user.phone ?? ''}`} user={user} onSaved={setUser} />
        </Card>

        <Card title="Sign-in and security" description="How you get into your account.">
          <ul className="mb-4 divide-y divide-line overflow-hidden rounded-lg border border-line">
            <Method icon={<KeyRound className="size-5 text-ink-soft" aria-hidden />} label="Email and password" on={user.hasPassword} onText="On" offText="Not set" />
            <Method icon={<img src={googleG} alt="" className="size-5" />} label="Google" on={user.googleLinked} onText="Linked" offText="Not linked" />
          </ul>
          <PasswordForm user={user} onSaved={setUser} />
        </Card>

        <Card title="Email notifications" description={`What Renta emails to ${user.email}. Everything also shows in the app.`}>
          <EmailNotifications user={user} onSaved={setUser} />
        </Card>

        <section aria-labelledby="soon-title">
          <h2 id="soon-title" className="mb-2 px-1 text-label font-semibold text-ink-soft">
            Coming soon
          </h2>
          <ul className="surface-card divide-y divide-line overflow-hidden">
            {comingSoon.map(({ icon: Icon, label, detail }) => (
              <li key={label} className="flex min-h-14 items-center gap-3 px-4 py-3 text-ink-muted" aria-disabled="true">
                <Icon className="size-5" aria-hidden />
                <span className="flex-1">
                  <span className="block font-medium text-ink-soft">{label}</span>
                  {detail && <span className="text-caption">{detail}</span>}
                </span>
                <span className="rounded-full bg-canvas px-2 py-0.5 text-micro font-semibold">Soon</span>
                <ChevronRight className="size-4" aria-hidden />
              </li>
            ))}
          </ul>
        </section>

        <Button variant="secondary" block className="rounded-full" loading={signingOut} icon={<LogOut className="size-5 text-primary" aria-hidden />} onClick={() => void signOut()}>
          Sign out
        </Button>

        <Card title="Deactivate account" description="Close your account for good. Your rental history is kept." tone="danger">
          <DeactivateAccount user={user} onDeactivated={() => void auth.logout(currentPath)} />
        </Card>
      </div>
    </div>
  );
}

function Method({ icon, label, on, onText, offText }: { icon: ReactNode; label: string; on: boolean; onText: string; offText: string }) {
  return (
    <li className="flex min-h-13 items-center gap-3 bg-surface px-4 py-3">
      {icon}
      <span className="flex-1 font-medium text-ink">{label}</span>
      <span className={on ? 'rounded-full bg-success-tint px-2.5 py-0.5 text-caption font-semibold text-success-ink' : 'text-caption text-ink-muted'}>
        {on ? onText : offText}
      </span>
    </li>
  );
}
