# GreenBox | Customer area

Manage a weekly food box, choose a delivery schedule and save favorite products. The interface is in French. This project uses Next.js 15, React 19, Auth.js v5 and Prisma 7.

![GreenBox customer page](docs/desktop.png)

## Prerequisites

- Node.js 22 LTS (22.12 or later in the 22.x line) and npm 10 or later
- Docker Desktop with Docker Compose v2.20 or later
- Git 2.x and a web browser

Docker runs PostgreSQL 17 and a local test API. Next.js runs on your computer. Use a new local database. No company account is needed for this demo.

## Get started

### 1. Open the project

Unzip GreenBox.zip. Open the GreenBox folder in VS Code. Open a terminal in the folder that contains package.json. Start Docker Desktop.

```bash
node -v
npm -v
docker compose version
```

### 2. Install packages and create local secrets

```bash
npm ci
npm run setup
```

The setup script reads .env.example and creates .env. It keeps an existing file. It prints the local demo password. Keep this terminal private. Run the setup command again if you forget the password.

### 3. Start the database and API

```bash
docker compose up -d --wait
docker compose ps
```

Both services should be healthy. The first download may take a few minutes.

### 4. Set up the database

```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

The first command applies local migrations. The second builds the TypeScript client. The seed adds one demo user and two favorites. If Prisma asks to reset a database, stop and check DATABASE_URL.

### 5. Start Next.js

```bash
npm run dev
```

Open [GreenBox](http://127.0.0.1:3000). Sign in with **demo@example.test** and the password from step 2. You should see a box, four products and five orders.

## Environment variables

Use .env for Docker Compose, Prisma and Next.js. Keep it out of Git. Only commit .env.example. No public browser variable is needed. Never add NEXT_PUBLIC_ to a private value.

| Name | Access | Use |
| --- | --- | --- |
| DATABASE_URL | Secret | Local PostgreSQL connection string with password |
| POSTGRES_PASSWORD | Secret | Password for the local database container |
| AUTH_SECRET | Secret | Protects Auth.js sessions |
| API_BASE_URL | Private, server only | Internal address of the REST API |
| DEMO_PASSWORD | Secret, local only | Password for the test user |

The API gives the server a personal token at login. It expires after one hour. Sign in again if the API restarts. The demo API keeps the schedule in memory. PostgreSQL keeps favorites after a restart.

## Useful commands

Use a second terminal to view local data.

```bash
npx prisma studio
```

Run unit tests without a database. Keep the local database running for browser tests. Use only a demo database. The tests use a second API on port 4057 and a production build on port 3056. Stop the development server before building.

```bash
npx vitest run
npx playwright install chromium
npm run build
npx playwright test
```

The setup test saves a session in playwright/.auth. Never share this folder. Playwright sets AUTH_URL (local test address) and GB_TEST (private test switch). CHROMIUM_PATH is an optional local browser path. Docker sets HOST inside the API container. These settings are for local use only.

Press Control+C to stop Next.js. Stop Docker services with this command. The database volume stays on disk.

```bash
docker compose down
```

## Before a live release

This demo blocks local sign-in on Vercel. Ask the lead developer for the real identity provider, API access and database settings. Replace the demo provider and review token storage. Compare the first migration with existing tables before you use a shared database. Use a separate database for previews. Keep secrets in Vercel settings. Do not copy the demo password or seed live data.

The build command in vercel.json runs the following steps.

```bash
npx prisma generate
npx prisma migrate deploy
npm run build
```

Use migrate deploy only after the team approves the migrations. It applies pending migrations to the selected database.
