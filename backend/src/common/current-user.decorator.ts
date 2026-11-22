import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserEntity } from '../modules/users/entities/user.entity.js';

/** The signed-in user, set by the JWT strategy. Only on routes behind the global JwtAuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserEntity =>
    context.switchToHttp().getRequest<Request & { user: UserEntity }>().user,
);
