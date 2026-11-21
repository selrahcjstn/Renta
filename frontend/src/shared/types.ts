/** Shapes shared across features. Money is always a decimal string (AGENTS.md section 8). */

export type RateUnit = 'hour' | 'day' | 'week' | 'month';

export type ItemStatus = 'active' | 'unavailable';

export type RentalStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'AGREEMENT_PENDING'
  | 'AGREEMENT_CONFIRMED'
  | 'ITEM_RELEASED'
  | 'ONGOING'
  | 'RETURN_PENDING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'OVERDUE';

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

export interface Shop {
  id: string;
  name: string;
  providerType: 'individual' | 'business';
  tagline: string;
  about: string;
  area: string;
  hours: string;
  lat: number;
  lng: number;
  /** Hue for the generated cover and logo, since no shop photos exist yet. */
  hue: number;
  /** Only from real reviews; null until a shop has some (design.md 10.7). */
  rating: { average: string; count: number } | null;
  joined: string;
}

export interface Item {
  id: string;
  shopId: string;
  categorySlug: string;
  name: string;
  description: string;
  rate: string;
  rateUnit: RateUnit;
  status: ItemStatus;
  conditions: string[];
  deposit: string | null;
  createdAt: string;
}

export interface RentalEvent {
  status: RentalStatus;
  at: string;
  by: 'renter' | 'owner' | 'system';
}

export interface Rental {
  id: string;
  itemId: string;
  startsAt: string;
  endsAt: string;
  estimate: string;
  status: RentalStatus;
  history: RentalEvent[];
  agreementVersion: number;
  renterAck: boolean;
  ownerAck: boolean;
  meetup: string;
}

export interface Message {
  id: string;
  from: 'me' | 'them';
  body: string;
  at: string;
}

export interface Conversation {
  id: string;
  shopId: string;
  itemId: string | null;
  unread: number;
  messages: Message[];
}
