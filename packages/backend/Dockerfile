# syntax=docker/dockerfile:1
FROM node:24-alpine

# Chromium for org chart PNG export (puppeteer-core)
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont tini
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

WORKDIR /app

# pnpm at the version of package.json's packageManager
RUN corepack enable

COPY ../../package.json ../../pnpm-lock.yaml ../../pnpm-workspace.yaml ./
COPY ../../patches ./patches
COPY ../../packages/backend/package.json ./packages/backend/
COPY ../../packages/shared/package.json ./packages/shared/
COPY ../../packages/emails/package.json ./packages/emails/
COPY ../../packages/editor/package.json ./packages/editor/
COPY ../../packages/graph/package.json ./packages/graph/

# Only the backend and the workspace packages it uses.
# Next.js comes with @react-email/ui (email preview, dev only) and makes the layer too big for the Nhost registry
# pnpm's store and metadata cache stay out of the layer, and so does pnpm itself.
RUN --mount=type=cache,id=pnpm,target=/root/.cache/pnpm \
  COREPACK_ENABLE_DOWNLOAD_PROMPT=0 pnpm install --frozen-lockfile --store-dir /root/.cache/pnpm/store --filter @rolebase/backend... \
  && rm -rf /root/.cache/node node_modules/.pnpm/next@* node_modules/.pnpm/@next+* node_modules/.pnpm/@react-email+ui@*

COPY ../.. .

# Precompile the backend (tsx would keep an esbuild service and sources in memory)
RUN node packages/backend/scripts/bundle.mjs

# Production builds of dependencies (React) use less memory
ENV NODE_ENV=production

# Keep the heap well below the container memory limit (Chromium runs outside of it)
ENV NODE_OPTIONS=--max-old-space-size=384

EXPOSE 8888

WORKDIR /app/packages/backend
# Run node directly (pnpm would add a process), under tini to reap Chromium's
# orphan processes and forward signals
CMD ["/sbin/tini", "--", "node", "--enable-source-maps", "dist/server.js"]
