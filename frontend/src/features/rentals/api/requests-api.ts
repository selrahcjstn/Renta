import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { RateUnit, RentalStatus } from '../../../shared/types';

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type RequestScope = 'open' | 'closed';
export type RequestAction = 'accept' | 'reject' | 'cancel';

/** A rental request as its renter or the item's owner sees it (GET /api/rental-requests/:id). */
export interface RentalRequest {
  id: string;
  status: RequestStatus;
  /** Set once accepted: the agreement and, later, handover progress. */
  rentalStatus: RentalStatus | null;
  startsAt: string;
  endsAt: string;
  message: string | null;
  role: 'renter' | 'owner';
  item: { id: string; name: string; categorySlug: string; rentalRate: string; rateUnit: RateUnit; depositAmount: string | null; coverUrl: string | null };
  shop: { id: string; name: string; logoUrl: string | null; area: string };
  renter: { id: string; fullName: string; avatarUrl: string | null };
  estimate: { units: number; total: string };
  /** `renta`: an admin, for example a request cancelled when an account or shop was suspended. */
  events: { status: RequestStatus; at: string; by: 'renter' | 'owner' | 'renta' }[];
  createdAt: string;
  updatedAt: string;
}

export interface NewRequest {
  itemId: string;
  startsAt: string;
  endsAt: string;
  message: string | null;
}

const keys = {
  all: ['requests'] as const,
  mine: (scope: RequestScope) => ['requests', 'mine', scope] as const,
  incoming: (scope?: RequestScope) => ['requests', 'incoming', scope ?? 'all'] as const,
  one: (id: string) => ['requests', 'one', id] as const,
};

/** Requests I sent (renter side). */
export function useMyRequests(scope: RequestScope) {
  return useQuery({
    queryKey: keys.mine(scope),
    queryFn: async () => (await api.get<RentalRequest[]>('/rental-requests/mine', { params: { scope } })).data,
  });
}

/** Requests for items in my shop (owner side). */
export function useIncomingRequests(enabled = true) {
  return useQuery({
    queryKey: keys.incoming(),
    enabled,
    queryFn: async () => (await api.get<RentalRequest[]>('/shops/mine/requests')).data,
  });
}

export function useRequest(id: string) {
  return useQuery({
    queryKey: keys.one(id),
    retry: false,
    queryFn: async () => (await api.get<RentalRequest>(`/rental-requests/${encodeURIComponent(id)}`)).data,
  });
}

/** Sends a request; every request list refreshes afterwards. */
export function useCreateRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: NewRequest) => (await api.post<RentalRequest>('/rental-requests', body)).data,
    onSuccess: (request) => {
      client.setQueryData(keys.one(request.id), request);
      void client.invalidateQueries({ queryKey: keys.all, predicate: (q) => q.queryKey[1] !== 'one' });
    },
  });
}

/** Accept, reject or cancel. The server decides what the viewer may do and returns the new state. */
export function useRequestAction(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: RequestAction) => (await api.post<RentalRequest>(`/rental-requests/${encodeURIComponent(id)}/${action}`)).data,
    onSuccess: (request) => {
      client.setQueryData(keys.one(request.id), request);
      void client.invalidateQueries({ queryKey: keys.all, predicate: (q) => q.queryKey[1] !== 'one' });
    },
  });
}

/** Which actions the viewer has on a request; mirrors the server's rules. */
export function availableActions(request: Pick<RentalRequest, 'role' | 'status'> & { rentalStatus?: RentalStatus | null }): RequestAction[] {
  // An accepted request can be cancelled only until the item is handed over.
  const cancellable = request.status === 'ACCEPTED' && (!request.rentalStatus || request.rentalStatus === 'AGREEMENT_PENDING' || request.rentalStatus === 'AGREEMENT_CONFIRMED');
  if (request.role === 'owner') {
    if (request.status === 'PENDING') return ['accept', 'reject'];
    return cancellable ? ['cancel'] : [];
  }
  return request.status === 'PENDING' || cancellable ? ['cancel'] : [];
}

/** One version of the agreed details (GET /api/rental-requests/:id/agreement). */
export interface AgreementVersion {
  version: number;
  startsAt: string;
  endsAt: string;
  rentalRate: string;
  rateUnit: RateUnit;
  units: number;
  estimatedTotal: string;
  depositTerms: string | null;
  meetingArrangement: string | null;
  conditionNotes: string | null;
  returnArrangement: string | null;
  terms: string | null;
  proposedBy: 'renter' | 'owner' | 'system';
  renterAckAt: string | null;
  ownerAckAt: string | null;
  createdAt: string;
}

export interface Agreement {
  status: RentalStatus;
  confirmed: boolean;
  canRevise: boolean;
  role: 'renter' | 'owner';
  current: AgreementVersion;
  history: AgreementVersion[];
}

export interface AgreementProposal {
  startsAt: string;
  endsAt: string;
  rentalRate: string;
  rateUnit: RateUnit;
  depositTerms: string | null;
  meetingArrangement: string | null;
  conditionNotes: string | null;
  returnArrangement: string | null;
  terms: string | null;
}

const agreementKey = (id: string) => ['requests', 'agreement', id] as const;

export function useAgreement(requestId: string, enabled: boolean) {
  return useQuery({
    queryKey: agreementKey(requestId),
    enabled,
    retry: false,
    queryFn: async () => (await api.get<Agreement>(`/rental-requests/${encodeURIComponent(requestId)}/agreement`)).data,
  });
}

/** Proposing or agreeing returns the new state; the request (its rental status) refreshes too. */
function useAgreementMutation<T>(requestId: string, send: (body: T) => Promise<Agreement>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (agreement) => {
      client.setQueryData(agreementKey(requestId), agreement);
      void client.invalidateQueries({ queryKey: keys.all, predicate: (q) => q.queryKey[1] !== 'agreement' });
    },
  });
}

export function useReviseAgreement(requestId: string) {
  return useAgreementMutation(requestId, async (body: AgreementProposal) =>
    (await api.post<Agreement>(`/rental-requests/${encodeURIComponent(requestId)}/agreement`, body)).data,
  );
}

export function useAcknowledgeAgreement(requestId: string) {
  return useAgreementMutation(requestId, async (version: number) =>
    (await api.post<Agreement>(`/rental-requests/${encodeURIComponent(requestId)}/agreement/acknowledge`, { version })).data,
  );
}

/** The status a request card shows: its rental progress once there is one. */
export const displayStatus = (request: Pick<RentalRequest, 'status' | 'rentalStatus'>): RentalStatus =>
  request.status === 'ACCEPTED' && request.rentalStatus ? request.rentalStatus : request.status;

export type RentalAction = 'handover' | 'receive' | 'acknowledge-return' | 'return';

/** Where the rental stands (GET /api/rental-requests/:id/rental). */
export interface Rental {
  status: RentalStatus;
  role: 'renter' | 'owner';
  dueAt: string | null;
  confirmedAt: string | null;
  releasedAt: string | null;
  receivedAt: string | null;
  returnAckAt: string | null;
  returnedAt: string | null;
  completedAt: string | null;
  actions: RentalAction[];
}

const rentalKey = (id: string) => ['requests', 'rental', id] as const;

export function useRental(requestId: string, enabled: boolean) {
  return useQuery({
    queryKey: rentalKey(requestId),
    enabled,
    retry: false,
    queryFn: async () => (await api.get<Rental>(`/rental-requests/${encodeURIComponent(requestId)}/rental`)).data,
  });
}

/** A handover or return step; the request, the agreement and every list refresh afterwards. */
export function useRentalAction(requestId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: RentalAction) =>
      (await api.post<Rental>(`/rental-requests/${encodeURIComponent(requestId)}/rental/${action}`)).data,
    onSuccess: (rental) => {
      client.setQueryData(rentalKey(requestId), rental);
      void client.invalidateQueries({ queryKey: keys.all, predicate: (q) => q.queryKey[1] !== 'rental' });
    },
  });
}

/** Statuses where the item is with the renter. */
export const OUT_STATUSES: RentalStatus[] = ['ITEM_RELEASED', 'ONGOING', 'OVERDUE', 'RETURN_PENDING'];
