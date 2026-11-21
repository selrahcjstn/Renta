import { Bell, ChevronRight, CircleHelp, Heart, LockKeyhole, MapPin, Store, type LucideIcon } from 'lucide-react';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { useLocationContext } from '../../../shared/location/LocationProvider';

interface Row {
  icon: LucideIcon;
  label: string;
  detail?: string;
}

/** Profile and settings (design.md 12.13). Account actions arrive with the auth module. */
export function ProfilePage() {
  const { location } = useLocationContext();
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

  return (
    <div className="page max-w-2xl pt-5 md:pt-8">
      <section className="relative overflow-hidden rounded-2xl bg-warm p-6">
        <div className="relative z-10 max-w-[60%]">
          <h1 className="text-h3 font-bold tracking-tight">Welcome to Renta</h1>
          <p className="mt-1 text-body text-ink-soft">
            Sign-in arrives with the accounts module. Until then you can explore with sample data.
          </p>
        </div>
        <PipMascot pose="thinking" className="absolute -bottom-2 right-3 w-32" />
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
    </div>
  );
}
