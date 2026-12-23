# Production API

An Express 5 API for user registration and login. It uses PostgreSQL with Drizzle ORM, JWT access and refresh tokens, and Arcjet request protection.

## Requirements

- Node.js 22 or later and npm
- Docker Engine with Docker Compose v2 for the recommended local setup
- PostgreSQL for running the application directly on your host

## Local development with Docker

The recommended setup starts the API and a local PostgreSQL database, runs the database migrations, and starts the API in watch mode:

```bash
npm run dev:docker
```

Alternatively, run the script directly:

```bash
./scripts/docker.sh dev setup
```

On the first run, the script creates `.env.dev` from `.env.dev.example`. The development environment uses local-only database credentials and development-only JWT secrets. `.env.dev` is ignored by Git; do not use its values in production.

The API is available at `http://localhost:3001`, and its health endpoint is `http://localhost:3001/health`. The PostgreSQL container is available to host tools at `localhost:5432` by default. Within Docker, the API connects to the database using the service name `db`.

If either host port is already in use, override it when starting the setup:

```bash
HOST_PORT=3002 DB_HOST_PORT=5433 npm run dev:docker
```

Common development commands:

```bash
./scripts/docker.sh dev logs
./scripts/docker.sh dev restart
./scripts/docker.sh dev down
```

The PostgreSQL data is stored in the `postgres_data` Docker volume and remains when you stop the stack. To remove the database and all its data, run:

```bash
docker compose --env-file .env.dev down -v
```

The development Compose setup mounts `src/` and `drizzle/` from the host, so source changes are picked up by Node's watch mode. The setup script applies migrations before starting the API.

## Production container

Production Compose runs the API only; it expects an externally hosted PostgreSQL database. Create a production environment file and replace every placeholder with the appropriate production value:

```bash
cp .env.example .env.production
```

At minimum, configure `database_url`, `client_url`, `ARCJET_KEY`, both JWT secrets, and their expiration values. Keep `.env.production` private and out of version control.

Build and start the production container:

```bash
./scripts/docker.sh prod up
```

Or use Compose directly:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

The production image runs as a non-root user, uses a read-only filesystem where practical, and has a `/health` container health check. `HOST_PORT` can be set to change the host port; the container listens on port `3001`.

## Run directly on your host

To run without Docker, install dependencies and create a local `.env` file:

```bash
npm ci
cp .env.example .env
```

Edit `.env` with a reachable PostgreSQL `database_url`, valid JWT secrets, and the correct `client_url`. Start PostgreSQL separately, apply migrations, then start the API:

```bash
npm run db:migrate
npm run dev
```

The default API port is `3001`; set `PORT` to change it.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Port the API listens on inside the container or on the host. Defaults to `3001`. |
| `HOST_PORT` | Host port mapped to the API container's port `3001`. |
| `DB_HOST_PORT` | Host port mapped to PostgreSQL's port `5432` in development. |
| `NODE_ENV` | Runtime environment. Use `development` locally and `production` for deployment. |
| `client_url` | Allowed CORS origin for the frontend. |
| `database_url` | PostgreSQL connection URL. In Docker development, use the `db` hostname from `.env.dev.example`. |
| `POSTGRES_DB` | Database name used by the local PostgreSQL container. |
| `POSTGRES_USER` | Local PostgreSQL username. |
| `POSTGRES_PASSWORD` | Local PostgreSQL password; use a strong unique value outside local development. |
| `ARCJET_KEY` | Arcjet API key. Optional in development; required in production. |
| `ACCESS_TOKEN_SECRET` | Secret used to sign access tokens. |
| `ACCESS_TOKEN_EXPIRES_IN` | Access-token expiry, for example `15m`. |
| `REFRESH_TOKEN_SECRET` | Secret used to sign refresh tokens. |
| `REFRESH_TOKEN_EXPIRES_IN` | Refresh-token expiry, for example `7d`. |

When `ARCJET_KEY` is blank in development, Arcjet is disabled. With a key, development rules run in dry-run mode. Production requires an Arcjet key and uses live rules.

## API

All API routes currently return JSON except the root route.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Basic API greeting. |
| `GET` | `/health` | Health status, timestamp, and process uptime. |
| `POST` | `/api/v1/auth/register` | Register a user. |
| `POST` | `/api/v1/auth/login` | Log in and issue tokens. |

### Register

```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Example User",
    "email": "user@example.com",
    "password": "example-password",
    "role": "user"
  }'
```

`name` is required, `email` must be valid, and `password` must contain at least eight characters. `role` is optional and defaults to `user`; accepted values are `user` and `admin`.

### Login

```bash
curl -i -X POST http://localhost:3001/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "user@example.com",
    "password": "example-password"
  }'
```

A successful login returns an access token and user details, and sets a `refreshToken` cookie. The refresh-token controller exists, but a refresh endpoint is not currently registered in the routes.

## Database and migrations

The Drizzle schema is in `src/modules/model/`; generated SQL migrations and metadata are in `drizzle/`. The `users` table stores the user's name, email, password hash, role, refresh token, and timestamps.

```bash
npm run db:generate  # Generate a migration from schema changes
npm run db:migrate   # Apply migrations using database_url
npm run db:studio    # Open Drizzle Studio
```

The Docker development setup applies migrations automatically. When running migration commands directly on your host, ensure `database_url` points to a database reachable from the host (for Docker's database, use `localhost` and the configured `DB_HOST_PORT`, not the internal `db` hostname).

## Project layout

```text
src/
  app.js                         Express middleware and HTTP routes
  index.js                       Loads environment variables and starts the server
  server.js                      Starts the Express listener
  config/
    arcjet/                      Arcjet configuration
    database/                    PostgreSQL pool and Drizzle client
    jwt/                         JWT creation and verification
    logger/                      Winston file logging
  modules/
    controller/                  Authentication request handlers
    middleware/                  Arcjet security middleware
    model/                       Drizzle database schema
    routes/                      Express route definitions
    validation/                  Zod request schemas
drizzle/                         SQL migrations and Drizzle metadata
scripts/docker.sh                Docker development and production helper
Dockerfile                       Production image
Dockerfile.dev                   Development image
docker-compose.yml               Development API and PostgreSQL services
docker-compose.prod.yml          Production API service
```

Winston writes `logs/combined.log` and `logs/error.log`. Docker stores container logs in a named volume.

## Quality checks

```bash
npm run lint
npm run format:check
```
