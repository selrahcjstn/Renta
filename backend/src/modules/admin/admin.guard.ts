import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { UserEntity } from '../users/entities/user.entity.js';

/**
 * Admin routes only (PRD 3.4). Runs after the global JwtAuthGuard, which has already loaded an
 * active user, so a suspended admin is refused too.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest<Request & { user?: UserEntity }>().user;
    if (user?.role !== 'admin') throw new ForbiddenException('Only admins can do this.');
    return true;
  }
}
