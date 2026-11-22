import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const IS_OPTIONAL_AUTH_KEY = 'isOptionalAuth';

/** Anyone may call the route; no token is read. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Anyone may call the route; a valid token, when sent, sets `req.user`. An invalid one is ignored. */
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH_KEY, true);
