import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import { LIVE_POLL_MS, useLiveConnected } from '../../live/live-context';

/** One in-app notification (GET /api/notifications). */
export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  /** An app path to open, such as /app/rentals/<id>. */
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

interface NotificationPage {
  notifications: AppNotification[];
  hasMore: boolean;
  unread: number;
}

/** New notifications show up at once over live updates; polling is the fallback, slower while live updates are on. */
const POLL_MS = 30_000;

const keys = {
  all: ['notifications'] as const,
  list: ['notifications', 'list'] as const,
  unread: ['notifications', 'unread'] as const,
};

export function useNotifications() {
  const live = useLiveConnected();
  return useInfiniteQuery({
    queryKey: keys.list,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => (await api.get<NotificationPage>('/notifications', { params: { before: pageParam } })).data,
    getNextPageParam: (page) => (page.hasMore ? page.notifications.at(-1)?.id : undefined),
    refetchInterval: live ? LIVE_POLL_MS : POLL_MS,
  });
}

/** Unread notifications, for the bell. */
export function useUnreadNotifications(enabled: boolean) {
  const live = useLiveConnected();
  return useQuery({
    queryKey: keys.unread,
    enabled,
    queryFn: async () => (await api.get<{ count: number }>('/notifications/unread')).data.count,
    refetchInterval: live ? LIVE_POLL_MS : POLL_MS,
  });
}

function useNotificationMutation<T>(send: (arg: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => void client.invalidateQueries({ queryKey: keys.all }),
  });
}

export const useMarkNotificationRead = () =>
  useNotificationMutation(async (id: string) => api.post(`/notifications/${encodeURIComponent(id)}/read`));

export const useMarkAllNotificationsRead = () => useNotificationMutation(async () => api.post('/notifications/read-all'));
