import { Injectable } from '@nestjs/common';
import { RouteThrottlerGuard } from './throttling.js';

/**
 * Rate limit per signed-in account (falling back to the IP), so one user cannot flood others
 * (PRD 9.1). The limit itself comes from @Throttle on each route, and is counted per route.
 */
@Injectable()
export class UserThrottlerGuard extends RouteThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return `user:${String(req.user?.id ?? req.ip)}`;
  }
}
