import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_OPTIONAL_AUTH_KEY, IS_PUBLIC_KEY } from './public.decorator.js';

/** Registered globally: every route needs a valid access token unless marked @Public() or @OptionalAuth(). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const flag = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [context.getHandler(), context.getClass()]);
    if (flag(IS_PUBLIC_KEY)) return true;
    if (flag(IS_OPTIONAL_AUTH_KEY)) {
      const header = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers['authorization'];
      if (!header) return true;
      try {
        await super.canActivate(context);
      } catch {
        // A bad or expired token on an optional route is treated as "not signed in".
      }
      return true;
    }
    return (await super.canActivate(context)) as boolean;
  }
}
