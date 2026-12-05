import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

/**
 * The Content-Security-Policy for the web app when the API serves it (WEB_DIR). Helmet's default
 * allows only this origin; the app also needs MapTiler (map style, tiles and geocoding), photos
 * from Cloudinary and Google profile pictures (any https image), MapLibre's blob: worker, and the
 * Google sign-in script and frame.
 */
export const WEB_APP_CSP = {
  defaultSrc: ["'self'"],
  baseUri: ["'self'"],
  objectSrc: ["'none'"],
  frameAncestors: ["'self'"],
  formAction: ["'self'"],
  scriptSrc: ["'self'", 'https://accounts.google.com/gsi/client'],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com/gsi/style'],
  imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
  fontSrc: ["'self'", 'data:'],
  connectSrc: ["'self'", 'https://api.maptiler.com', 'https://accounts.google.com/gsi/'],
  workerSrc: ["'self'", 'blob:'],
  childSrc: ["'self'", 'blob:'],
  frameSrc: ['https://accounts.google.com/gsi/'],
  upgradeInsecureRequests: [],
};

const isApi = (path: string) => path === '/api' || path.startsWith('/api/') || path.startsWith('/uploads/');

/**
 * Serves the built web app (frontend `npm run build` output) from the API, so the site and the
 * API share one origin and the SameSite=Strict session cookies work. Hashed files under /assets
 * are cached for a year; any other page request that isn't for the API gets index.html, so links
 * such as /app/items/… open directly.
 */
export function serveWebApp(app: INestApplication, dir: string) {
  const root = resolve(dir);
  const index = join(root, 'index.html');
  if (!existsSync(index)) throw new Error(`WEB_DIR has no index.html (looked in ${root})`);
  (app as NestExpressApplication).useStaticAssets(root, {
    index: false,
    dotfiles: 'ignore',
    setHeaders: (res, path) => {
      res.setHeader('Cache-Control', path.startsWith(join(root, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || isApi(req.path) || !req.accepts('html')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(index);
  });
}
