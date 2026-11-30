import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import pg from 'pg';
import { Subject, filter, type Observable } from 'rxjs';
import { env } from '../../config/env.js';
import { EVENTS_CHANNEL, type LiveEvent } from './live-events.js';

const RETRY_MS = 2000;

/**
 * Listens on the live-events channel with one dedicated database connection and hands each event
 * to the open streams of the people it names. If the connection drops it reconnects; events sent
 * while it was down are missed, which the apps' slower polling covers.
 */
@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private readonly events = new Subject<LiveEvent>();
  private client: pg.Client | null = null;
  private retry: NodeJS.Timeout | null = null;
  private closed = false;

  onModuleInit() {
    void this.connect();
  }

  async onModuleDestroy() {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    const client = this.client;
    this.client = null;
    await client?.end().catch(() => undefined);
    this.events.complete();
  }

  /** The events for one person. */
  forUser(userId: string): Observable<LiveEvent> {
    return this.events.pipe(filter((event) => event.userIds.includes(userId)));
  }

  private async connect() {
    this.retry = null;
    const client = new pg.Client({ connectionString: env.databaseUrl });
    client.on('notification', (message) => {
      if (message.channel !== EVENTS_CHANNEL || !message.payload) return;
      try {
        this.events.next(JSON.parse(message.payload) as LiveEvent);
      } catch {
        this.logger.warn('Ignored a live event that was not JSON');
      }
    });
    client.on('error', (error) => this.lost(client, error));
    client.on('end', () => this.lost(client));
    try {
      await client.connect();
      await client.query(`LISTEN ${EVENTS_CHANNEL}`);
      this.client = client;
    } catch (error) {
      this.lost(client, error);
    }
  }

  private lost(client: pg.Client, error?: unknown) {
    if (this.closed || this.retry || (this.client && this.client !== client)) return;
    this.client = null;
    if (error) this.logger.warn(`Live events connection lost, retrying: ${error instanceof Error ? error.message : 'unknown error'}`);
    client.end().catch(() => undefined);
    this.retry = setTimeout(() => void this.connect(), RETRY_MS);
  }
}
