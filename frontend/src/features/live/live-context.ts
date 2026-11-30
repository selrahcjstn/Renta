import { createContext, useContext } from 'react';

/** Whether the live-updates stream is open, so polling can slow down. */
export const LiveContext = createContext(false);

export const useLiveConnected = () => useContext(LiveContext);

/** How often lists still refresh while live updates are on, in case an event was missed. */
export const LIVE_POLL_MS = 60_000;
