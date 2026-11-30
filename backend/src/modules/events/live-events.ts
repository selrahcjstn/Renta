import type { DbClient } from '../../prisma/prisma.service.js';

/** The PostgreSQL channel live events travel on (PRD 5.10, live updates). */
export const EVENTS_CHANNEL = 'renta_events';

/**
 * A hint that something changed for these people, so their open apps reload it now instead of on
 * the next poll. It carries ids only, never content: the app reads the change through the API,
 * with the usual access checks.
 */
export interface LiveEvent {
  userIds: string[];
  kind: 'notification' | 'message';
  /** For messages: the conversation to reload. */
  conversationId?: string;
}

/**
 * Announces a change. Call it inside the transaction that makes the change: PostgreSQL delivers a
 * NOTIFY only when that transaction commits, and never if it rolls back, so nobody is told about a
 * change that didn't happen. Every API server listening on the channel gets it.
 */
export async function publish(client: DbClient, event: LiveEvent): Promise<void> {
  if (event.userIds.length === 0) return;
  await client.query(
    client.raw.sql`SELECT pg_notify(${EVENTS_CHANNEL}, ${JSON.stringify(event)})::text AS sent`.returnsRow({ sent: { codecId: 'pg/text@1', nullable: true } }).build(),
  );
}
