# WorkFlow

WorkFlow is a React frontend, a Nitro API, and a PostgreSQL database. The supported local run path uses Docker Compose.

## Requirements

- Docker Desktop with Compose

## Configure and run

1. Copy `.env.example` to `.env` if `.env` does not already exist.
2. Set `POSTGRES_PASSWORD` and the matching password in `DATABASE_URL`.
3. For a local demo login, set `DEMO_MODE=true`. The demo admin email is `admin@workflow.local` by default.
4. Start the services from this directory:

   ```sh
   docker compose up --build -d
   ```

Open <http://localhost>. The API health endpoint is available at <http://localhost/api/health>.

Click **Continue as Demo Admin** to open the local admin account. The first demo login seeds `WorkFlow Demo Team` with sample projects, tasks, team members, and activity. Demo mode is for local demos; set `DEMO_MODE=false` and rebuild the frontend for Neon Auth sign-in. To stop the services, run `docker compose down`; `docker compose down -v` also removes the local database volume.

## Services

- Frontend: Vite build served by Nginx on port 80
- Backend: Nitro API on port 3001
- Database: PostgreSQL 16

The frontend auth and demo settings are embedded at build time. Rebuild the frontend after changing them.
