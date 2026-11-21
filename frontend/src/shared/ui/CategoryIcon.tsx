import {
  Bike,
  Camera,
  Car,
  Laptop,
  Package,
  PartyPopper,
  Shirt,
  Tent,
  Wrench,
  type LucideProps,
} from 'lucide-react';

/** The Lucide names the API sends in `category.icon` (backend/prisma/seed.ts). */
const ICONS = {
  camera: Camera,
  laptop: Laptop,
  wrench: Wrench,
  tent: Tent,
  'party-popper': PartyPopper,
  car: Car,
  bike: Bike,
  shirt: Shirt,
};

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Package;
  return <Icon aria-hidden strokeWidth={1.9} {...props} />;
}
