import {
  BadRequestException,
  INestApplication,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { env } from './config/env.js';
import { serveWebApp, WEB_APP_CSP } from './web-app.js';

const messages = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) =>
    Object.values(error.constraints ?? {}).concat(
      messages(error.children ?? []),
    ),
  );

/** `webDir`: the built web app to serve alongside the API (defaults to WEB_DIR; tests pass their own). */
export function configureApp(app: INestApplication, { webDir = env.webDir }: { webDir?: string | null } = {}) {
  app.setGlobalPrefix('api');
  // Behind a reverse proxy, trust its X-Forwarded-For so rate limiting sees each client's own IP.
  if (env.trustProxy !== undefined) {
    app.getHttpAdapter().getInstance().set('trust proxy', env.trustProxy);
  }
  app.use(
    webDir
      ? helmet({
          contentSecurityPolicy: { directives: WEB_APP_CSP },
          // Google sign-in opens a popup that must be able to report back.
          crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
        })
      : helmet(),
  );
  app.use(cookieParser());
  // Uploaded photos. The web app runs on another origin, so these files may be embedded cross-origin.
  // Every file gets a new random name and is never rewritten, so browsers may keep it for a year.
  (app as NestExpressApplication).useStaticAssets(resolve(env.uploadDir), {
    prefix: '/uploads/',
    index: false,
    dotfiles: 'deny',
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  });
  if (webDir) serveWebApp(app, webDir);
  app.enableCors({ origin: env.frontendOrigin, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          message: 'Validation failed',
          errors: messages(errors),
        }),
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
}
