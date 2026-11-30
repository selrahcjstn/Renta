import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler';

/** The loose limit on every route, counted per account (or IP) across all routes together. */
export const API_THROTTLER = 'api';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A limit read as each request arrives, so .env (and tests) can change it. */
const envLimit = (key: string, fallback: number) => () => Number(process.env[key] ?? fallback);

/**
 * Two kinds of limit (PRD 9.1). "default" is used only by routes that ask for it with a route
 * guard: sign-in routes (5 a minute per IP and email) and the writes in WRITE_LIMITS. "api" is
 * applied to every route by ApiThrottlerGuard.
 */
export const throttlerOptions = (): ThrottlerModuleOptions => ({
  errorMessage: 'Too many requests. Wait a little and try again.',
  throttlers: [
    { name: 'default', ttl: MINUTE, limit: envLimit('AUTH_RATE_LIMIT', 5) },
    { name: API_THROTTLER, ttl: MINUTE, limit: envLimit('API_RATE_LIMIT', 300) },
  ],
});

/** Per-account limits on writes that could flood other people, each counted per route. Use with UserThrottlerGuard. */
export const WRITE_LIMITS = {
  rentalRequest: { default: { limit: envLimit('REQUEST_RATE_LIMIT', 20), ttl: HOUR } },
  listing: { default: { limit: envLimit('LISTING_RATE_LIMIT', 30), ttl: HOUR } },
  photo: { default: { limit: envLimit('UPLOAD_RATE_LIMIT', 60), ttl: HOUR } },
  review: { default: { limit: envLimit('REVIEW_RATE_LIMIT', 10), ttl: HOUR } },
  conversation: { default: { limit: envLimit('CONVERSATION_RATE_LIMIT', 30), ttl: HOUR } },
};

/** A guard for one route's own limit: leaves the every-route "api" limit to ApiThrottlerGuard. */
export abstract class RouteThrottlerGuard extends ThrottlerGuard {
  override async onModuleInit() {
    await super.onModuleInit();
    this.throttlers = this.throttlers.filter((t) => t.name !== API_THROTTLER);
  }
}

/**
 * The every-route limit, registered globally after the JWT guard so it can count per account. One
 * counter for all routes together, so spreading requests over many routes doesn't get around it.
 */
@Injectable()
export class ApiThrottlerGuard extends ThrottlerGuard {
  override async onModuleInit() {
    await super.onModuleInit();
    this.throttlers = this.throttlers.filter((t) => t.name === API_THROTTLER);
  }

  protected override async getTracker(req: Record<string, any>): Promise<string> {
    return `user:${String(req.user?.id ?? req.ip)}`;
  }

  protected override generateKey(_context: ExecutionContext, tracker: string, name: string): string {
    return createHash('sha256').update(`${name}-${tracker}`).digest('hex');
  }
}
