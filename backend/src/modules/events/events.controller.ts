import { Controller, Req, Sse, type MessageEvent } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { interval, map, merge, of, takeUntil, timer, type Observable } from 'rxjs';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { EventsService } from './events.service.js';

/** Keeps proxies from closing a quiet stream. */
const PING_MS = 25_000;

/** When the access token on this request expires, in ms since the epoch. The guard has already verified it. */
function tokenExpiry(req: Request): number {
  const token = req.headers.authorization?.split(' ')[1] ?? '';
  const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString() || '{}') as { exp?: number };
  return (payload.exp ?? 0) * 1000;
}

@ApiTags('events')
@ApiBearerAuth()
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /**
   * A server-sent event stream of hints that something changed for me: `notification` (reload
   * notifications, requests and rentals) and `message` (reload that conversation). It sends `ready`
   * first and `ping` every 25 seconds, and ends when the access token expires, so the app
   * reconnects with a fresh one and a suspended account stops getting events.
   */
  @Sse()
  @ApiOperation({ summary: 'Live updates for me (server-sent events); ends when the access token expires' })
  @ApiOkResponse({ description: 'text/event-stream of ready, ping, notification and message events' })
  stream(@CurrentUser() user: UserEntity, @Req() req: Request): Observable<MessageEvent> {
    return merge(
      of<MessageEvent>({ type: 'ready', data: {} }),
      this.events.forUser(user.id).pipe(map((event): MessageEvent => ({ type: event.kind, data: { conversationId: event.conversationId ?? null } }))),
      interval(PING_MS).pipe(map((): MessageEvent => ({ type: 'ping', data: {} }))),
    ).pipe(takeUntil(timer(Math.max(0, tokenExpiry(req) - Date.now()))));
  }
}
