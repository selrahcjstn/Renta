import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { RateUnit } from '../../../shared/types';

/** The admin dashboard's data (PRD 5.12). Admins see emails; nobody else does. */

export interface PersonRef {
  id: string;
  fullName: string;
  email: string;
  status: AccountStatus;
}
export interface ShopRef {
  id: string;
  name: string;
  status: ShopStatus;
}

export type AccountStatus = 'active' | 'suspended' | 'deactivated';
export type ShopStatus = 'active' | 'paused' | 'deactivated' | 'suspended';
export type ListingStatus = 'draft' | 'active' | 'unavailable' | 'archived' | 'hidden';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export interface AuditEntry {
  id: string;
  action: string;
  targetType: 'user' | 'provider' | 'item' | 'review' | 'report' | 'rental';
  targetId: string;
  targetLabel: string;
  note: string | null;
  adminName: string;
  createdAt: string;
}

export interface AdminSummary {
  users: { total: number; flagged: number };
  shops: { total: number; flagged: number };
  listings: { total: number; flagged: number };
  rentals: { total: number; flagged: number };
  rentalsOut: number;
  openReports: number;
  recentActions: AuditEntry[];
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'renter' | 'owner' | 'admin';
  status: AccountStatus;
  shops: ShopRef[];
  openReports: number;
  createdAt: string;
}

export interface AdminShop {
  id: string;
  name: string;
  status: ShopStatus;
  providerType: 'individual' | 'business';
  area: string | null;
  owner: PersonRef;
  listings: number;
  createdAt: string;
}

export interface AdminItem {
  id: string;
  name: string;
  status: ListingStatus;
  rentalRate: string;
  rateUnit: RateUnit;
  shop: ShopRef;
  createdAt: string;
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  hiddenAt: string | null;
  author: PersonRef;
  shop: ShopRef;
  createdAt: string;
}

export interface AdminReport {
  id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  reporter: PersonRef;
  target: { type: 'item' | 'provider' | 'user' | 'message' | 'rental'; id: string; label: string; detail: string | null };
  /** What can be hidden or suspended for this report; null for rentals and removed targets. */
  subject: { type: 'item' | 'provider' | 'user'; id: string; label: string; status: string } | null;
  openOnTarget: number;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AdminRental {
  id: string;
  state: string;
  startsAt: string;
  endsAt: string;
  itemName: string;
  shop: ShopRef;
  renter: PersonRef;
  createdAt: string;
}

export interface Page<T> {
  results: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListParams {
  q?: string;
  status?: string;
  page?: number;
}

interface Lists {
  users: AdminUser;
  shops: AdminShop;
  items: AdminItem;
  reviews: AdminReview;
  reports: AdminReport;
  rentals: AdminRental;
  audit: AuditEntry;
}
export type ListKind = keyof Lists;

const clean = (params: ListParams) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

export function useAdminSummary() {
  return useQuery({ queryKey: ['admin', 'summary'], queryFn: async () => (await api.get<AdminSummary>('/admin/summary')).data });
}

/** One page of an admin table. The previous page stays on screen while the next one loads. */
export function useAdminList<K extends ListKind>(kind: K, params: ListParams) {
  return useQuery({
    queryKey: ['admin', kind, clean(params)],
    queryFn: async () => (await api.get<Page<Lists[K]>>(`/admin/${kind}`, { params: clean(params) })).data,
    placeholderData: keepPreviousData,
  });
}

/**
 * Every moderation action, by path: `users/<id>/suspend`, `items/<id>/hide`, … A note is the
 * reason; it is required for suspending and hiding. Refreshes every admin view afterwards.
 */
export function useAdminAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ path, note }: { path: string; note?: string }) => (await api.post(`/admin/${path}`, { note: note || null })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useUpdateReport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, note }: { id: string; status: Exclude<ReportStatus, 'open'>; note?: string }) =>
      (await api.patch<AdminReport>(`/admin/reports/${id}`, { status, note: note || null })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin'] }),
  });
}
