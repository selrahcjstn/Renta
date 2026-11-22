import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** Rate limit per signed-in account, so one user cannot flood conversations (PRD 9.1). */
@Injectable()
export class MessageThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return `messages:${String(req.user?.id ?? req.ip)}`;
  }
}
