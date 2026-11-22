import { Bell, ChevronRight, CircleHelp, Heart, KeyRound, LockKeyhole, LogOut, MapPin, Store, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import googleG from '../../../assets/brand/google-g.svg';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { formatDate } from '../../../shared/lib/format';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { Button } from '../../../shared/ui/Button';
import { UserAvatar } from '../../../shared/ui/UserAvatar';
import { useAuth } from '../../auth/context/useAuth';

interface Row {
  icon: LucideIcon;
  label: string;
  detail?: string;
}

const ROLE_LABEL = { renter: 'Renter', owner: 'Owner', admin: 'Administrator' } as const;

/** Profile and settings (design.md 12.13). Only reachable when signed in (RequireAuth). */
export function ProfilePage() {
  const auth = useAuth();
  const { location } = useLocationContext();
  const currentPath = useLocation().pathname;
  const [signingOut, setSigningOut] = useState(false);
  if (auth.status !== 'authenticated') return null;
  const { user } = auth;

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: 'Renting',
      rows: [
        { icon: Heart, label: 'Saved items' },
        { icon: MapPin, label: 'Location preferences', detail: location.label },
        { icon: Bell, label: 'Notifications', detail: 'In-app' },
      ],
    },
    {
      title: 'Owners',
      rows: [{ icon: Store, label: 'Open your own rental shop', detail: 'List items you own' }],
    },
    {
      title: 'Account',
      rows: [
        { icon: LockKeyhole, label: 'Privacy and security' },
        { icon: CircleHelp, label: 'Help and reporting' },
      ],
    },
  ];

  async function signOut() {
    setSigningOut(true);
    await auth.logout(currentPath); // RequireAuth then sends this sign-in-only page home.
  }

  return (
    <div className="page max-w-2xl pt-5 md:pt-8">
      <section className="relative overflow-hidden rounded-2xl bg-warm p-6">
        <div className="relative z-10 flex items-center gap-4 pr-24 sm:pr-32">
          <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-16 text-h4 shadow-card" />
          <div className="min-w-0">
            <h1 className="truncate text-h3 font-bold tracking-tight">{user.fullName}</h1>
            <p className="truncate text-body text-ink-soft">{user.email}</p>
            <p className="mt-2 inline-flex rounded-full bg-white/70 px-2.5 py-0.5 text-caption font-semibold text-ink">
              {ROLE_LABEL[user.role]} · since {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
        <PipMascot pose="default" className="absolute -bottom-3 right-2 w-28 sm:w-32" />
      </section>

      <section className="mt-6" aria-labelledby="signin-methods">
        <h2 id="signin-methods" className="mb-2 px-1 text-label font-semibold text-ink-soft">
          Sign-in methods
        </h2>
        <ul className="surface-card divide-y divide-line overflow-hidden">
          <li className="flex min-h-14 items-center gap-3 px-4 py-3">
            <KeyRound className="size-5 text-ink-soft" aria-hidden />
            <span className="flex-1 font-medium text-ink">Email and password</span>
            <span className={user.hasPassword ? 'text-caption font-semibold text-success-ink' : 'text-caption text-ink-muted'}>
              {user.hasPassword ? 'On' : 'Not set'}
            </span>
          </li>
          <li className="flex min-h-14 items-center gap-3 px-4 py-3">
            <img src={googleG} alt="" className="size-5" />
            <span className="flex-1 font-medium text-ink">Google</span>
            <span className={user.googleLinked ? 'text-caption font-semibold text-success-ink' : 'text-caption text-ink-muted'}>
              {user.googleLinked ? 'Linked' : 'Not linked'}
            </span>
          </li>
        </ul>
      </section>

      {groups.map((group) => (
        <section key={group.title} className="mt-6" aria-labelledby={`g-${group.title}`}>
          <h2 id={`g-${group.title}`} className="mb-2 px-1 text-label font-semibold text-ink-soft">
            {group.title}
          </h2>
          <ul className="surface-card divide-y divide-line overflow-hidden">
            {group.rows.map(({ icon: Icon, label, detail }) => (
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
      ))}

      <Button variant="danger" block className="mt-8 rounded-full" loading={signingOut} icon={<LogOut className="size-5" aria-hidden />} onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
}
