#!/bin/sh
set -eu

# The named node_modules volume survives container rebuilds. Compare its
# installed lockfile fingerprint with the bind-mounted project lockfile so
# dependency installation runs only when package-lock.json actually changes.
lock_hash="$(sha256sum package-lock.json | cut -d ' ' -f 1)"
installed_hash="$(cat node_modules/.package-lock.sha256 2>/dev/null || true)"

if [ "$lock_hash" != "$installed_hash" ]; then
  echo "package-lock.json changed; refreshing dependencies..."
  HUSKY=0 npm ci --legacy-peer-deps
  npx prisma generate
  printf '%s\n' "$lock_hash" > node_modules/.package-lock.sha256
fi

# Apply pending migrations to the development database before starting Next.
npx prisma migrate deploy

exec npm run dev -- --hostname 0.0.0.0
