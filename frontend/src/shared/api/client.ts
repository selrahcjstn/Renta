import axios, { type InternalAxiosRequestConfig } from 'axios';
import { config } from '../config';
import { refreshSession } from './refresh';
import { sessionEvents, tokenStore } from './token-store';

/** The client for all API calls. `withCredentials` lets the browser send the httpOnly refresh cookie. */
export const api = axios.create({ baseURL: config.apiUrl, withCredentials: true, timeout: 10_000 });

/** Same server, no interceptors. Used for refresh, so refreshing can never trigger a refresh. */
export const authClient = axios.create({ baseURL: config.apiUrl, withCredentials: true, timeout: 10_000 });

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const isAuthCall = (url: string | undefined) => url?.startsWith('/auth/');

api.interceptors.request.use((request) => {
  const token = tokenStore.get();
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

/** On a 401, refresh once (shared by every request that failed at the same time) and retry. */
api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) throw error;
  const original = error.config as RetriableConfig | undefined;
  if (error.response?.status !== 401 || !original || original._retried || isAuthCall(original.url)) {
    throw error;
  }
  original._retried = true;
  try {
    await refreshSession();
  } catch {
    tokenStore.set(null);
    sessionEvents.expired();
    throw error;
  }
  return api(original);
});
