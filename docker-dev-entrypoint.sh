#!/bin/sh
set -eu

# Compose starts the app as soon as the database container starts. Wait here
# instead of making "docker compose up -d" block on a cold MariaDB healthcheck.
echo "Waiting for MariaDB..."
attempt=0
until nc -z mariadb 3306 >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 120 ]; then
    echo "MariaDB did not become reachable within 120 seconds." >&2
    exit 1
  fi
  sleep 1
done

# Named volumes keep node_modules across container/image rebuilds. Refresh
# dependencies only when package-lock.json changes.
lock_hash="$(sha256sum package-lock.json | cut -d ' ' -f 1)"
schema_hash="$(sha256sum prisma/schema.prisma | cut -d ' ' -f 1)"
installed_lock_hash="$(cat node_modules/.package-lock.sha256 2>/dev/null || true)"
installed_schema_hash="$(cat node_modules/.prisma-schema.sha256 2>/dev/null || true)"
refresh_prisma=0

if [ "$lock_hash" != "$installed_lock_hash" ]; then
  echo "package-lock.json changed; refreshing dependencies..."
  HUSKY=0 npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund
  refresh_prisma=1
fi

if [ "$schema_hash" != "$installed_schema_hash" ]; then
  echo "prisma/schema.prisma changed; regenerating Prisma Client..."
  refresh_prisma=1
fi

if [ "$refresh_prisma" -eq 1 ]; then
  ./node_modules/.bin/prisma generate
fi

printf '%s\n' "$lock_hash" > node_modules/.package-lock.sha256
printf '%s\n' "$schema_hash" > node_modules/.prisma-schema.sha256

echo "Applying pending database migrations..."
./node_modules/.bin/prisma migrate deploy

exec npm run dev -- --hostname 0.0.0.0
