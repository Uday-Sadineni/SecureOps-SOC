# Architecture

## System overview

SOC Dashboard is a single Node.js/Express service that:

1. Ingests security events over HTTP (`POST /logs`).
2. Runs them through an in-process detection engine backed by Redis counters.
3. Persists confirmed alerts and aggregate stats in MongoDB.
4. Pushes live updates to connected analysts over Socket.IO.
5. Serves the built React SPA and its API from the same origin (no CORS needed in production).

```mermaid
flowchart TD
    subgraph Sources
        A[Monitored Systems / Log Shippers]
    end

    subgraph Backend["Express Server (server.js)"]
        B[REST API]
        C[Zod Validators]
        D[Normalizer]
        F[Detector Router]
        H[Service Route]
        I[Socket.IO Server]
    end

    subgraph Data["Data Layer"]
        R[(Redis)]
        M[(MongoDB)]
    end

    subgraph Client["React SPA"]
        UI[Dashboard / Live Alerts / Logs / Management / Profile]
    end

    A -->|events| B --> C --> D
    D -->|counters| R
    D --> F
    F -->|detectors read config + counters| R
    F -->|confirmed alerts| H --> M
    M -->|change streams| H
    H --> I
    I -->|new-alert, dashboardUpdate, new-log, socClients| UI
    UI -->|REST fetch + login| B
    B -->|sessions| R
```

## Component responsibilities

| Directory | Responsibility |
| --- | --- |
| `backend/server.js` | Wires everything together: Express app, HTTP server, Socket.IO, sessions, Helmet, rate limiting, and all routes. Also owns graceful shutdown. |
| `backend/Engine/` | The detection pipeline: `Normalizer.js` (ingest), `router.js` (dispatch to detectors), `serviceRoute.js` (persist confirmed alerts), `Detectors/` (rule implementations). |
| `backend/services/` | Business logic used by routes and the engine — alerts, dashboard aggregation, detector management, sockets, profile lookups, structured logging. |
| `backend/models/` | Mongoose schemas: `Alert`, `Detector`, `User`, `Dashboard`. |
| `backend/dataBases/` | Connection setup for MongoDB (`mangoDB.js`) and Redis (`redisDB.js`), plus low-level Redis counter helpers. |
| `backend/cache/` | In-memory caches that sit in front of MongoDB: detector configuration (`detectors.cache.js`) and the dashboard aggregate document (`dashboard.cache.js`). |
| `backend/middlewares/` | `CheckLogin.js` (credential verification) and `validator.js` (Zod schemas for incoming logs/login payloads). |
| `backend/scripts/` | Standalone CLI utilities for operators (seed users/detectors, start/stop Redis). Not imported by the server. |
| `frontend/src/` | React SPA — see [FRONTEND.md](./FRONTEND.md) for details. |

## Request lifecycles

### 1. Ingesting a security event

```mermaid
sequenceDiagram
    participant Src as Log Source
    participant API as Express (/logs)
    participant Val as Zod Validator
    participant Norm as Normalizer
    participant Redis
    participant Router as Detector Router
    participant Det as Detectors
    participant Svc as serviceRoute
    participant Mongo
    participant IO as Socket.IO

    Src->>API: POST /logs { ip, type, user?, userAgent? }
    API->>Val: logValidator(body)
    Val-->>API: success/failure
    API->>Norm: normalizer(data)
    Norm->>Redis: increment per-IP counters (updateData)
    Norm->>Redis: fetch current summary for IP
    Norm->>Router: route(data, summary)
    Router->>Det: run matching detectors(data, summary)
    Det->>Redis: SET NX lock (de-dupe within TTL)
    Det-->>Router: alert object | null
    Router->>Svc: serviceRoute(alerts) [if any triggered]
    Svc->>Mongo: Alert.insertMany(...)
    Mongo-->>Mongo: change stream fires
    Mongo->>IO: (via dashboardService) emit "new-alert" / "dashboardUpdate"
    IO-->>Src: (n/a — pushed to connected analyst clients)
```

### 2. Analyst session & live dashboard

```mermaid
sequenceDiagram
    participant User as Browser (React)
    participant API as Express
    participant Redis
    participant Mongo
    participant IO as Socket.IO

    User->>API: POST /api/login {email, password}
    API->>Mongo: CheckLogin -> User.findOne + bcrypt.compare
    API->>Redis: create session (connect-redis)
    API-->>User: session cookie

    User->>API: GET /pre-fetch-dashboard (cookie)
    API->>API: cached dashboard (cache/dashboard.cache.js)
    API-->>User: dashboard snapshot

    User->>IO: socket.connect() (cookie-authenticated)
    IO-->>User: "socClients" (live analyst count)
    Mongo-->>IO: change stream event
    IO-->>User: "new-alert" / "dashboardUpdate" / "new-log"
```

## Authentication & session handling

- Sessions are stored in **Redis** via `connect-redis`, shared between HTTP requests and Socket.IO connections (the Express session middleware is reused inside `io.use(...)`).
- Passwords are hashed with **bcrypt** (see `middlewares/CheckLogin.js`).
- `POST /api/login` is protected by an `express-rate-limit` rule (3 attempts / 3 minutes), logging rate-limit violations via the structured `logger`.
- `Helmet` is applied globally for standard security headers.
- Two auth middlewares exist in `server.js`:
  - `auth` — used on data-fetching routes, also logs the login result.
  - `auth2` — a silent variant used for the sidebar's `/ping` heartbeat, so it doesn't spam the log with "logged in" messages every 10 seconds.

## Caching strategy

Two lightweight in-memory caches avoid round-tripping to MongoDB on the hot path:

- **`cache/detectors.cache.js`** — loads all `Detector` documents into a `detectorConfig` object keyed by name at boot (and after any Management update), so every detector check on the ingestion path is a plain object lookup instead of a DB query.
- **`cache/dashboard.cache.js`** — keeps the single `Dashboard` aggregate document in memory and mutates it incrementally as MongoDB change-stream events arrive, so `GET /pre-fetch-dashboard` never needs to hit MongoDB in the steady state.

## Real-time layer

- **MongoDB Change Streams** on the `Alert` and `Dashboard` collections are the source of truth for "something changed" — this requires MongoDB to run as a **replica set** (even a single-node one works for local dev).
- **Socket.IO** broadcasts three main events to all connected analysts:
  - `new-alert` — a newly inserted or updated `Alert` document.
  - `dashboardUpdate` — the refreshed `Dashboard` aggregate.
  - `socClients` — live count of connected sockets (used for the "analysts online" stat).
  - `new-log` — every structured log line emitted by `services/logger.js`, powering the "All Logs" view.

## Graceful shutdown

`server.js` registers a `SIGINT` handler (`stopServer`) that, in order: closes Socket.IO, closes both MongoDB change streams, closes the Mongoose connection, quits the Redis client, and finally closes the HTTP server — logging each step so shutdown behavior is auditable.
