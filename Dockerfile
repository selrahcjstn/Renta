# Renta image (used by Render; see render.yaml). Build context: the repository root.
# Stage 1 builds the web app; stage 2 builds the API, which serves the web app on the same address
# (WEB_DIR), so the site and the API share one origin and the session cookies work.

FROM node:24-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Read at build time. Render passes the service's environment variables in as build arguments.
ARG VITE_API_URL=/api
ARG VITE_MAPTILER_KEY=""
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_API_URL=$VITE_API_URL VITE_MAPTILER_KEY=$VITE_MAPTILER_KEY VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npm run build

FROM node:24-slim
WORKDIR /app
# Dependencies first, so this layer is cached until package-lock.json changes.
# Dev dependencies are kept on purpose: the Prisma CLI applies the migrations at start-up.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build
COPY --from=web /web/dist ./web

ENV NODE_ENV=production
ENV WEB_DIR=/app/web
# Render sets PORT itself; 3000 is only the local default.
ENV PORT=3000
EXPOSE 3000

COPY backend/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

CMD ["docker-entrypoint.sh"]
