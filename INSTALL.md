# Docker setup

## Prerequisites

- Docker Desktop with the Compose v2 plugin.
- A configured `.env` file:

```bash
cp .env.docker.example .env
```

Set a secure `AUTH_SECRET` in `.env`.

## Local development (default)

The default Compose file runs Next.js in development mode. It builds only the
Dockerfile's `deps` stage; it does not run `next build`, copy a production
runtime image, or recursively change ownership of the entire application.
Source files are bind-mounted for hot reload. `node_modules` and the Next.js
development cache live in named volumes and survive container recreation.

First run (or after changing the dependency lockfile) can take longer because
npm must install dependencies. Once those volumes are initialized, normal
starts and source-code changes should not reinstall packages or rebuild the
production app.

```powershell
docker compose up -d --build
docker compose logs -f app
```

Open http://localhost:3000.

The app container waits for MariaDB internally, so Compose can return promptly
without blocking for the database healthcheck. On first database initialization,
the app may take longer to become ready even though `docker compose up -d`
has returned.

If you change `package-lock.json` or `prisma/schema.prisma`, recreate the app
container so the entrypoint can refresh dependencies / Prisma Client:

```powershell
docker compose up -d --build app
```

Stop the stack without deleting persistent data:

```powershell
docker compose down
```

Do not use `docker compose down -v` unless you intend to delete the database,
uploads, installed dependencies, and development caches.

## Production

Production remains a separate, explicit workflow. It runs `next build` and
uses the Dockerfile's production runner stage:

```powershell
docker compose -f docker-compose.prod.yml up -d --build
```

Seed the admin user once, after the production app is running:

```powershell
docker compose -f docker-compose.prod.yml exec app node prisma/seed.js
```

## Useful commands

```powershell
docker compose logs -f app
docker compose ps
docker compose down
```

Uploaded files are stored in the `uploads` volume. MariaDB data is stored in
the `mariadbdata` volume.
