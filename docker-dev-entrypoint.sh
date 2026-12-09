#!/bin/sh
set -eu

# The named node_modules volume survives container rebuilds. Compare its
# dependency and Prisma-schema fingerprints with the bind-mounted project so
# npm ci runs only when the lockfile changes and Prisma Client only when schema changes.
lock_hash="$(sha256sum package-lock.json | cut -d ' ' -f 1)"
schema_hash="$(sha256sum prisma/schema.prisma | cut -d ' ' -f 1)"
installed_lock_hash="$(cat node_modules/.package-lock.sha256 2>/dev/null || true)"
installed_schema_hash="$(cat node_modules/.prisma-schema.sha256 2>/dev/null || true)"
refresh_prisma=0

if [ "$lock_hash" != "$installed_lock_hash" ]; then
  echo "package-lock.json changed; refreshing dependencies..."
  HUSKY=0 npm ci --legacy-peer-deps
  refresh_prisma=1
fi

if [ "$schema_hash" != "$installed_schema_hash" ]; then
  echo "prisma/schema.prisma changed; regenerating Prisma Client..."
  refresh_prisma=1
fi

if [ "$refresh_prisma" -eq 1 ]; then
  npx prisma generate
fi

printf '%s\n' "$lock_hash" > node_modules/.package-lock.sha256
printf '%s\n' "$schema_hash" > node_modules/.prisma-schema.sha256
# Apply pending migrations to the development database before starting Next.
npx prisma migrate deploy

exec npm run dev -- --hostname 0.0.0.0
