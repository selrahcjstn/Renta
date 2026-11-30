import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState, type ReactNode } from 'react';
import { refreshSession } from '../../shared/api/refresh';
import { sessionEvents, tokenStore } from '../../shared/api/token-store';
import { config } from '../../shared/config';
import { useAuth } from '../auth/context/useAuth';
import { readEventStream, type LiveEvent } from './event-stream';
import { LiveContext } from './live-context';

const MAX_RETRY_MS = 30_000;

/** A new access token. If the session is over, it ends here like it would after any refused request. */
async function renew(): Promise<string> {
  try {
    return (await refreshSession()).accessToken;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      tokenStore.set(null);
      sessionEvents.expired();
    }
    throw error;
  }
}

/** Reloads what an event says changed. `ready` (a new or renewed stream) reloads everything it covers, in case events were missed. */
function apply(client: QueryClient, event: LiveEvent) {
  const reload = (queryKey: readonly unknown[]) => void client.invalidateQueries({ queryKey });
  if (event.type === 'notification' || event.type === 'ready') {
    reload(['notifications']);
    reload(['requests']);
  }
  if (event.type === 'message' || event.type === 'ready') {
    const id = (event.data as { conversationId?: string } | null)?.conversationId;
    reload(['conversations', 'list']);
    reload(['conversations', 'unread']);
    reload(id ? ['conversations', 'messages', id] : ['conversations', 'messages']);
  }
}

/**
 * Live updates while signed in: keeps GET /api/events open and reloads notifications, requests and
 * conversations the moment the server says they changed. The stream ends when the access token
 * expires; it then reconnects with a fresh one. On network errors it retries, waiting up to 30
 * seconds, and polling (slower while connected) keeps everything current meanwhile.
 */
export function LiveUpdatesProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const signedIn = useAuth().status === 'authenticated';
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    void (async () => {
      let failures = 0;
      while (!controller.signal.aborted) {
        try {
          const token = tokenStore.get() ?? (await renew());
          const outcome = await readEventStream(`${config.apiUrl}/events`, token, controller.signal, (event) => {
            if (event.type === 'ready') {
              setConnected(true);
              failures = 0;
            }
            apply(client, event);
          });
          setConnected(false);
          // The token expired or was refused: get a new one before reconnecting.
          if (outcome === 'unauthorized' || tokenStore.get() === token) await renew();
        } catch {
          setConnected(false);
          if (controller.signal.aborted) return;
          failures++;
          await wait(Math.min(MAX_RETRY_MS, 1000 * 2 ** failures));
        }
      }
    })();
    return () => {
      controller.abort();
      setConnected(false);
    };
  }, [client, signedIn]);

  return <LiveContext value={connected}>{children}</LiveContext>;
}
