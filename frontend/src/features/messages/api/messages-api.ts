import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import { LIVE_POLL_MS, useLiveConnected } from '../../live/live-context';
import type { RateUnit } from '../../../shared/types';

/** A private thread between a renter and a shop (GET /api/conversations/:id). */
export interface Conversation {
  id: string;
  role: 'renter' | 'owner';
  with: { kind: 'shop' | 'renter'; id: string; name: string; imageUrl: string | null };
  item: { id: string; name: string; categorySlug: string; rentalRate: string; rateUnit: RateUnit; coverUrl: string | null } | null;
  rentalRequest: { id: string; status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' } | null;
  lastMessage: { body: string; at: string; mine: boolean } | null;
  unread: number;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  body: string;
  at: string;
  mine: boolean;
}

interface MessagePage {
  messages: ChatMessage[];
  hasMore: boolean;
}

export type ConversationTarget = { shopId: string } | { itemId: string } | { rentalRequestId: string };

/**
 * New messages arrive at once over live updates. Polling is the fallback: quickly inside an open
 * thread, slowly elsewhere, and once a minute everywhere while live updates are on.
 */
const THREAD_POLL_MS = 5_000;
const INBOX_POLL_MS = 30_000;
const PAGE_SIZE = 30;

const keys = {
  all: ['conversations'] as const,
  list: ['conversations', 'list'] as const,
  unread: ['conversations', 'unread'] as const,
  one: (id: string) => ['conversations', 'one', id] as const,
  messages: (id: string) => ['conversations', 'messages', id] as const,
};

export function useConversations() {
  const live = useLiveConnected();
  return useQuery({
    queryKey: keys.list,
    queryFn: async () => (await api.get<Conversation[]>('/conversations')).data,
    refetchInterval: live ? LIVE_POLL_MS : INBOX_POLL_MS,
  });
}

/** Threads with unread messages, for the navigation badge. */
export function useUnreadConversations(enabled: boolean) {
  const live = useLiveConnected();
  return useQuery({
    queryKey: keys.unread,
    enabled,
    queryFn: async () => (await api.get<{ conversations: number }>('/conversations/unread')).data.conversations,
    refetchInterval: live ? LIVE_POLL_MS : INBOX_POLL_MS,
  });
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: keys.one(id),
    retry: false,
    queryFn: async () => (await api.get<Conversation>(`/conversations/${encodeURIComponent(id)}`)).data,
  });
}

/**
 * Messages, newest page first in the cache; "Show earlier messages" loads older pages. Polling
 * refreshes the pages already loaded, so new messages appear without a reload.
 */
export function useMessages(id: string, enabled: boolean) {
  const live = useLiveConnected();
  return useInfiniteQuery({
    queryKey: keys.messages(id),
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (await api.get<MessagePage>(`/conversations/${encodeURIComponent(id)}/messages`, { params: { limit: PAGE_SIZE, before: pageParam } })).data,
    getNextPageParam: (page) => (page.hasMore ? page.messages[0]?.id : undefined),
    refetchInterval: live ? LIVE_POLL_MS : THREAD_POLL_MS,
  });
}

/** All loaded messages in reading order (oldest first). */
export const inOrder = (data: InfiniteData<MessagePage> | undefined): ChatMessage[] =>
  data ? [...data.pages].reverse().flatMap((page) => page.messages) : [];

export function useSendMessage(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => (await api.post<ChatMessage>(`/conversations/${encodeURIComponent(id)}/messages`, { body })).data,
    onSuccess: (message) => {
      // Show it at once at the end of the newest page, then let the lists catch up.
      client.setQueryData<InfiniteData<MessagePage>>(keys.messages(id), (data) =>
        data
          ? { ...data, pages: data.pages.map((page, i) => (i === 0 && !page.messages.some((m) => m.id === message.id) ? { ...page, messages: [...page.messages, message] } : page)) }
          : data,
      );
      void client.invalidateQueries({ queryKey: keys.list });
    },
  });
}

/** Marks a thread read and refreshes the counts that depend on it. */
export function useMarkRead(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post(`/conversations/${encodeURIComponent(id)}/read`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.unread });
      void client.invalidateQueries({ queryKey: keys.list });
    },
  });
}

export function useStartConversation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (target: ConversationTarget) => (await api.post<Conversation>('/conversations', target)).data,
    onSuccess: (conversation) => {
      client.setQueryData(keys.one(conversation.id), conversation);
      void client.invalidateQueries({ queryKey: keys.list });
    },
  });
}
