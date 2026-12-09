# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS deps
WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
# Prisma's install hook only needs the schema. Copying all migrations here
# would invalidate the dependency-install layer whenever a migration changes.
COPY prisma/schema.prisma ./prisma/schema.prisma

# Reuse downloaded npm tarballs even when the dependency layer must be rebuilt.
RUN --mount=type=cache,target=/root/.npm npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund \
    && sha256sum package-lock.json | cut -d ' ' -f 1 > node_modules/.package-lock.sha256 \
    && sha256sum prisma/schema.prisma | cut -d ' ' -f 1 > node_modules/.prisma-schema.sha256

# ─── builder ──────────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

RUN apk add --no-cache openssl

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate
# Keep Next.js compiler cache across image rebuilds. Source changes still rebuild
# the app, but Turbopack/Next can reuse cached compilation artifacts.
RUN --mount=type=cache,id=lumi-next-cache,target=/app/.next/cache npm run build

# Pre-compile seed.ts → seed.js (ts-node not available in slim runner)
RUN node_modules/.bin/tsc --module commonjs --target ES2020 --esModuleInterop --skipLibCheck prisma/seed.ts

# ─── runner ───────────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Standalone Next.js output (server.js + traced runtime node_modules)
COPY --from=builder /app/.next/standalone ./
# Static assets must be placed alongside the standalone server
COPY --from=builder /app/.next/static ./.next/static
# Public directory (also needed by standalone)
COPY --from=builder /app/public ./public
# Prisma migrations, schema, and compiled seed.js
COPY --from=builder /app/prisma ./prisma
# The compiled seed imports this local module at runtime.
COPY --from=builder /app/lib/permissions.js ./lib/permissions.js
# Wiki markdown files (read at runtime by lib/wiki.ts)
COPY --from=builder /app/docs ./docs
# Keep the full dependency tree for the Prisma CLI used by the entrypoint.
# Prisma Client was generated in the builder and is already included here.
COPY --from=builder /app/node_modules ./node_modules

COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh && \
    mkdir -p public/uploads && \
    chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENTRYPOINT ["/bin/sh", "docker-entrypoint.sh"]
