# SafeRide

**A commuter safety and guardian response demo built with Next.js and PostgreSQL.**

Raise an SOS in the commuter console and follow the same alert through the guardian inbox, from pending to resolution. SafeRide also simulates ride tracking, manages trusted contacts, and turns incident reports into map overlays and risk scores using a synthetic New Delhi dataset.

[Quick start](#quick-start) · [Try the demo](#try-the-demo) · [Architecture](#architecture) · [API](#api-reference) · [Testing](#testing)

> **Demo only.** Use synthetic data. SOS alerts stay within SafeRide. The app sends no calls, texts, or emergency dispatch, and its risk scores are for demonstration.

## Features

| Feature | What it demonstrates |
| --- | --- |
| Commuter console · `/dashboard` | Hold to raise an SOS, stand down, track a simulated ride, manage up to three trusted contacts, and report incidents. |
| Guardian inbox · `/guardian` | Review active alerts, accept or decline a pending alert, resolve an accepted alert, and view incident and activity summaries. |
| Incident analytics | Visualize K-means hazard zones and explore a logistic-regression score based on location and hour. |
| Interactive walkthrough · `/saferide-guide.html` | Step through the system overview and SOS request flow, including failure cases. Open **Interactive system guide** in the landing-page footer. Use **Download guide** for an offline copy. |

## Quick start

**Requires** Node.js 22.6+, npm, and either Docker Compose or a PostgreSQL instance. The Compose configuration uses PostgreSQL 16.

Run these commands from the directory containing [package.json](package.json):

```sh
cp .env.example .env.local
npm ci
docker compose up -d --wait db
npm run db:push
npm run dev
```

In Windows PowerShell, use `Copy-Item .env.example .env.local` for the first command. If you already have PostgreSQL, skip the Compose command and set `DATABASE_URL` to your database before running `npm run db:push`.

Open [localhost:3000](http://localhost:3000) and sign in as `demo` with the password in your local `.env.local`.

## Try the demo

1. Open [the commuter console](http://localhost:3000/dashboard) and [the guardian inbox](http://localhost:3000/guardian) in separate tabs.
2. Stand down from the seeded pending SOS in the commuter console to reveal the trigger.
3. Hold the SOS button, **Space**, or **Enter** for **1.4 seconds** to create a new alert.
4. Watch the alert appear in the guardian inbox on its next poll. Choose **Accept**, then **Mark resolved**. The commuter console updates on its next poll.

Both consoles poll for SOS updates every four seconds. A fresh database is seeded automatically on the first dashboard visit with demo identities, rides, contacts, incident reports, and alerts.

## Architecture

The two React consoles call JSON routes in the Next.js App Router. The API resolves seeded demo identities and validates inputs before querying PostgreSQL. Hazard-zone clustering and prediction run in the same server process.

```mermaid
flowchart LR
    C["Commuter console"] --> API["Next.js proxy and API"]
    G["Guardian inbox"] --> API
    API --> DB["Drizzle and PostgreSQL"]
    API --> ML["Clustering and prediction"]
    ML --> DB
```

**Stack** · Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · Lucide · Drizzle ORM · PostgreSQL

### Engineering details

- **Atomic SOS replacement.** Creating an alert locks the commuter row and replaces any prior active alert within the same transaction. Status updates enforce the allowed transitions in the database query. [SOS route handlers](src/app/api/sos)
- **Safe retries and concurrent writes.** The seed transaction serializes initialization, contact creation enforces a three-contact limit under contention, and repeated ride completion preserves the original timestamp. [Seed implementation](src/lib/seed.ts) · [HTTP integration tests](tests/workflows.test.mjs)
- **Location simulation.** The commuter console attempts an in-bounds browser position fix and can use a simulated position. Demo rides replay a route and send periodic location updates. [Dashboard implementation](src/components/dashboard/DashboardShell.tsx)

### Repository layout

| Area | Source |
| --- | --- |
| Pages and styling | [src/app](src/app), including the App Router entry points, shared layout, and Tailwind CSS 4 styles |
| UI and map | [src/components](src/components), including commuter and guardian shells, the canvas-based `SafetyMap`, charts, landing sections, and shared hooks and toasts |
| Access and HTTP endpoints | [src/proxy.ts](src/proxy.ts) and [src/app/api](src/app/api) |
| Shared logic | [src/lib](src/lib), including client requests, DTOs, validation, demo identity, geographic helpers, seed data, and analytics |
| Persistence | [src/db](src/db), including commuters, guardians, trusted contacts, rides, SOS requests, and incident reports |
| Tooling | [package.json](package.json), [drizzle.config.ts](drizzle.config.ts), [docker-compose.yml](docker-compose.yml), and the Next.js, TypeScript, ESLint, and PostCSS configs |
| Tests and walkthrough | [tests](tests) and [public/saferide-guide.html](public/saferide-guide.html) |

See the [project audit and roadmap](PROJECT_AUDIT_AND_IMPROVEMENT_ROADMAP.md) for the implementation history and remaining design work.

### Analytics

| Output | Inputs and implementation | In-process cache |
| --- | --- | --- |
| Hazard zones | [`getHazardZones`](src/lib/analytics.ts) clusters incident coordinates with K-means. With at least six reports it chooses three to five clusters based on report count, then derives display radii, incident counts, categories, and relative risk labels. | 60 seconds |
| Incident probability | `getIncidentProbability` scores hour, latitude, and longitude using logistic regression implemented in [src/lib/ml.ts](src/lib/ml.ts). Incident records provide positive examples and generated locations and times provide synthetic negative examples. The displayed percentage is bounded to 3–97%. | 15 minutes for the trained model |

The thresholds and generated examples shape the results. A prediction is a demo model score, and a hazard zone summarizes report density. Each server process maintains its own caches. A new incident clears both caches in the process that handles the write.

## API reference

SOS transitions are `pending → accepted, declined, or cancelled` and `accepted → resolved or cancelled`. Declined, resolved, and cancelled alerts are terminal.

<details>
<summary>Endpoint reference</summary>

All paths below are relative to the SafeRide server. Write bodies are JSON. Coordinates must be finite and within −90 to 90 degrees latitude and −180 to 180 degrees longitude. Use UUIDs where an endpoint expects a record ID.

| Method and path | Request and result |
| --- | --- |
| `GET /api/health` | Runs a database connectivity query. Returns `{ ok: true }` or HTTP 500 with `{ ok: false }`. |
| `POST /api/seed` | Initializes the demo dataset. `?force=1` returns HTTP 403. |
| `GET /api/sos` | Lists up to 30 recent alerts. Add `?active=1` for pending and accepted alerts. |
| `POST /api/sos` | Accepts `{ lat, lng }` and returns the new pending alert. |
| `PATCH /api/sos/[id]` | Accepts `{ status }` and returns the ID and updated status when the current state allows the transition. |
| `GET /api/rides` | Lists rides for the seeded commuter. |
| `POST /api/rides` | Requires `startLocation` and `endLocation`. Accepts optional vehicle details and endpoint coordinates. Returns the new ride ID. |
| `PATCH /api/rides/[id]` | Accepts `{ lat, lng }` for a position update or `{ "action": "end" }` to complete the ride. Repeating completion preserves its original timestamp. |
| `GET /api/contacts` | Lists the seeded commuter’s trusted contacts. |
| `POST /api/contacts` | Requires `name` and `phone`, with optional `relation`. Returns HTTP 409 when the three-contact limit is reached. |
| `DELETE /api/contacts/[id]` | Removes a contact associated with the seeded commuter. |
| `GET /api/incidents` | Lists recent reports. `?limit=` defaults to 80 and is capped at 200. |
| `POST /api/incidents` | Requires `category`, `lat`, and `lng`. Accepts optional `description` and boolean `anonymous`. Returns the new report ID. |
| `GET /api/analytics/hazard-zones` | Returns `{ zones, computedAt }`. |
| `GET /api/analytics/incident-probability` | Requires `lat` and `lng`. Optional `hour` defaults to the server’s current hour, then is rounded and bounded to 0–23. Returns the score, risk level, inputs, and training sample count. |
| `GET /api/stats` | Returns summary counts, an hourly incident distribution, and category totals. |

Validation errors typically return HTTP 400. Missing records return 404. Conflicting transitions and unmet demo state can return 409. See the [route handlers](src/app/api) for exact payloads and responses.

</details>

## Testing

```powershell
npm run check
npm run build
```

`npm test` runs five validation tests. `npm run test:integration` runs six HTTP scenarios inside one parent test. The integration suite covers access and origin checks, concurrent initialization, contact limits, concurrent SOS writes and actions, ride retries, and analytics refresh.

For integration tests, point `DATABASE_URL` at a **fresh disposable database**, configure a dedicated `SAFERIDE_DEMO_PASSWORD`, and run `npm run db:push`, `npm run build`, and `npm start` with that configuration. **Run the suite before opening either dashboard**, since dashboard initialization populates the database and the tests require empty tables at startup. In a second PowerShell window:

```powershell
$env:SAFERIDE_TEST_ORIGIN = 'http://127.0.0.1:3000'
$env:SAFERIDE_TEST_PASSWORD = '<password configured for the test server>'
npm run test:integration
```

## Configuration and deployment

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. The example matches the local Compose service. |
| `SAFERIDE_DEMO_PASSWORD` | Shared HTTP Basic password for username `demo`. Required in production. |
| `SAFERIDE_PUBLIC_ORIGIN` | Browser-facing origin for deployments behind a TLS-terminating proxy, with no trailing slash. |
| `SAFERIDE_TEST_ORIGIN`, `SAFERIDE_TEST_PASSWORD` | Loopback origin and server password used by the HTTP integration tests. |

For a private deployment, configure a strong demo password and a PostgreSQL connection, apply the schema with `npm run db:push`, then run `npm run build` and `npm start`. Serve over HTTPS, keep `.env.local` out of version control, and configure health probes with the demo credentials. The proxy protects the landing page, both consoles, the guide, and all API routes.

**Access model.** The password grants access to both consoles and the same synthetic dataset. Contacts and rides use the seeded commuter identity. SOS reads are shared, and SOS updates enforce current-state rules without per-user ownership checks. SOS creation atomically replaces active alerts for the seeded commuter. There is no time-based submission quota. Individual user sessions, role-based permissions, and external dispatch are outside the demo’s scope.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Database connection or missing-table error | Confirm PostgreSQL is running, `DATABASE_URL` points to the intended database, and `npm run db:push` completed. The health endpoint checks connectivity only. |
| Sign-in keeps prompting or production returns 503 | Check the username `demo`, the configured password, and whether the server loaded the correct environment. Restart it after changing variables. |
| Write requests return 403 behind a proxy | Check the browser-facing origin against `SAFERIDE_PUBLIC_ORIGIN`. |
| SOS trigger is hidden on the first visit | The dataset includes a pending alert. Use **Stand down** in the commuter console or complete the alert from the guardian inbox. |
| Turbopack cannot create a Windows junction during build | Try `npm run build -- --webpack` in that environment. |
