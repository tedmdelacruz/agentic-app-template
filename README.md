# Full-Stack Async Starter

A production-shaped template for building apps with a **Django Ninja** API and a **React /
TanStack Start** frontend, wired for **background jobs with live progress over SSE**. Clone it,
copy the env files, and `docker compose up`.

## Tech Stack

**Backend** (`backend/`, Python 3.12, managed with [uv](https://docs.astral.sh/uv/))
- [Django 5](https://www.djangoproject.com/) + [Django Ninja](https://django-ninja.dev/) REST API, served over ASGI by **uvicorn**
- **PostgreSQL 16** (`psycopg` 3)
- **Celery** worker + **Redis** (broker + result backend), with a **Flower** dashboard
- **JWT auth** (PyJWT) with a query-param variant for `EventSource`/SSE
- **Server-Sent Events** endpoint streaming live Celery task progress
- Django **admin** enabled; linting/formatting/typing via **black**, **flake8**, **mypy**

**Frontend** (`frontend/`, Node 22, TypeScript)
- [TanStack Start](https://tanstack.com/start) (SSR) on **Vite 7** + [TanStack Router](https://tanstack.com/router) (file-based) + [TanStack Query](https://tanstack.com/query)
- **Tailwind v4** + [shadcn/ui](https://ui.shadcn.com/) (Slate theme, all components installed)
- localStorage JWT storage with automatic refresh on 401

**Orchestration**: Docker Compose — six services.

## Services & Ports

| Service    | URL / Port              | Description                          |
| ---------- | ----------------------- | ------------------------------------ |
| `frontend` | http://localhost:5173   | TanStack Start app                   |
| `backend`  | http://localhost:3000   | Django Ninja API (`/api`, `/admin`)  |
| `flower`   | http://localhost:5555   | Celery task/worker dashboard         |
| `worker`   | —                       | Celery worker (no host port)         |
| `db`       | 5432 (internal)         | PostgreSQL 16                        |
| `redis`    | 6379 (internal)         | Broker (db 0) + result backend (db 1)|

API docs (OpenAPI/Swagger): http://localhost:3000/api/docs

## Quickstart

```bash
# 1. Create the env files from the templates (one-time)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Build and start everything
docker compose up --build

# 3. In another terminal, create an admin user to log in with
docker compose exec backend uv run python manage.py createsuperuser
```

Then open http://localhost:5173, sign in, and visit **/app** to start a background job and watch it
stream progress in real time.

> The committed `.env.example` values are for **local development only**. Change
> `DJANGO_SECRET_KEY` and the Postgres credentials before deploying anywhere non-local.

## Project Structure

```
backend/
  config/            Django project: settings, urls, asgi, celery
  apps/core/
    api.py           Ninja API: auth (JWT), jobs, SSE stream
    auth.py          JWT create/decode + HttpBearer auth classes
    tasks.py         Example Celery task with progress updates
    models.py        Job model (records enqueued tasks)
    admin.py         Job registered in Django admin
frontend/
  src/
    routes/          File-based routes (__root, index, login, _authenticated/app)
    components/ui/    shadcn/ui components
    api/client.ts    Auth + job API client (token storage, SSE)
    styles/app.css    Tailwind v4 + shadcn theme tokens
docker-compose.yml   Six services: db, redis, backend, worker, flower, frontend
```

Routes under `frontend/src/routes/_authenticated/` are guarded by a JWT check (the `_` prefix is a
TanStack pathless layout route — it adds the guard without adding a URL segment).

## Common Commands

```bash
# Lifecycle
docker compose up                 # start (add --build after dependency changes)
docker compose down               # stop
docker compose logs -f backend    # tail a service's logs

# Django
docker compose exec backend uv run python manage.py createsuperuser
docker compose exec backend uv run python manage.py makemigrations
docker compose exec backend uv run python manage.py migrate

# Backend quality checks
docker compose run --rm backend uv run black .
docker compose run --rm backend uv run flake8
docker compose run --rm backend uv run mypy .

# Frontend
docker compose run --rm --no-deps frontend npm run typecheck
```

## Extending

- **Add a shadcn component**: `docker compose run --rm --no-deps frontend npx shadcn@latest add <name>`
- **Add a route**: create `frontend/src/routes/<name>.tsx` exporting a `Route` via
  `createFileRoute`; the route tree regenerates on dev/build. Put authenticated pages under
  `_authenticated/`.
- **Add an API endpoint**: add a handler to `backend/apps/core/api.py` (or a new router); protect it
  with `auth=JWTAuth()`.
- **Add a background task**: define a `@shared_task` in `backend/apps/core/tasks.py`; it's
  autodiscovered by Celery.

## License

[MIT](./LICENSE)
