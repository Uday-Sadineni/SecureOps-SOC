# SOC Dashboard

A real-time **Security Operations Center (SOC) dashboard** for ingesting security telemetry, detecting suspicious behavior, and giving analysts a live view of alerts, threats, and detector health — built with a custom rule-based detection engine, MongoDB, Redis, and WebSockets.

<p>
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express%205-339933?logo=node.js&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white">
  <img alt="Redis" src="https://img.shields.io/badge/Redis-Cache%20%2F%20Sessions-DC382D?logo=redis&logoColor=white">
  <img alt="Socket.IO" src="https://img.shields.io/badge/Socket.IO-Realtime-010101?logo=socket.io&logoColor=white">
</p>

---

## Overview

SOC Dashboard receives raw security events (logins, HTTP requests, user agents, etc.) from monitored systems, normalizes and aggregates them in Redis, and runs them through a pipeline of pluggable **detectors** that flag suspicious patterns such as brute-force login attempts, credential fuzzing, web/subdomain enumeration, and automated attack tooling. Confirmed alerts are persisted in MongoDB and pushed to connected analysts instantly over WebSockets, powering a live React dashboard.

## Key Features

- 🔴 **Real-time alert feed** — new alerts and dashboard stats stream to every connected analyst via Socket.IO and MongoDB change streams.
- 🧠 **Rule-based detection engine** — a router dispatches incoming events to the relevant detectors (brute force, credential fuzzing, web/subdomain enumeration, automation-tool fingerprinting).
- ⚙️ **Configurable detectors** — thresholds and active/inactive state are stored in MongoDB and hot-reloaded into an in-memory cache, so analysts can tune detection without redeploying.
- 🚀 **In-memory caching layer** — dashboard stats and detector rules are cached to avoid hammering MongoDB on every request/event.
- 🔐 **Session-based authentication** — Redis-backed sessions, bcrypt password hashing, Helmet security headers, and login rate-limiting.
- 📊 **Analyst dashboard UI** — live alert breakdown, resolution stats, online analyst counts, full alert log with triage actions, detector management panel, and analyst profiles.
- ✅ **Schema validation** — all incoming log/event and login payloads are validated with Zod before touching the system.

## Architecture

```mermaid
flowchart TD
    A[Monitored Systems / Log Sources] -->|POST /logs| B[Express API]
    B --> C[Zod Validator]
    C --> D[Normalizer]
    D --> E[(Redis: per-IP counters)]
    D --> F[Detector Router]
    F --> G1[Brute Force Detector]
    F --> G2[Credentials Fuzzing Detector]
    F --> G3[Web Enumeration Detector]
    F --> G4[Subdomain Enumeration Detector]
    F --> G5[Automation Tool Detector]
    G1 --> H[Service Route]
    G2 --> H
    G3 --> H
    G4 --> H
    G5 --> H
    H -->|insert alert| I[(MongoDB: Alerts)]
    I -->|change stream| J[Dashboard Service]
    J -->|update| K[(MongoDB: Dashboard)]
    J --> L[Socket.IO]
    L -->|live push| M[React Dashboard]
    N[Analyst Login] --> O[Redis Session Store]
    O --> M
```

### How an event becomes an alert

1. A log source `POST`s an event (`login`, `failedLogin`, `reqs`, `userAgent`, etc.) to `/logs`.
2. The event is validated with **Zod**, then passed to the **Normalizer**, which increments per-IP counters in **Redis** (e.g. failed logins, unique paths hit, 404s).
3. The **Router** looks at the event type and forwards the current Redis summary to the relevant **detectors**.
4. Each detector checks the summary against configurable thresholds (cached in memory from MongoDB). If a threshold is crossed, it emits an alert and de-duplicates using a short-lived Redis lock key.
5. Confirmed alerts are written to MongoDB. A **change stream** on the `Alert` collection updates the aggregated `Dashboard` document and broadcasts the new alert to every connected client over **Socket.IO**.
6. The React frontend updates in real time — no polling required.

## Tech Stack

| Layer          | Technology                                                   |
| -------------- | ------------------------------------------------------------- |
| Frontend       | React 19, Vite, Socket.IO client                              |
| Backend        | Node.js, Express 5, Socket.IO                                 |
| Database       | MongoDB + Mongoose (persistent storage, change streams)       |
| Cache/Sessions | Redis (event counters, detector locks, session store)         |
| Auth           | express-session, connect-redis, bcrypt, Helmet, rate-limiting |
| Validation     | Zod                                                             |

## Project Structure

```
SOC_dashboard/
├── backend/
│   ├── server.js                # App entry: Express + Socket.IO + routes
│   ├── Engine/
│   │   ├── Normalizer.js        # Ingests raw events, updates Redis
│   │   ├── router.js            # Routes events to relevant detectors
│   │   ├── serviceRoute.js      # Persists confirmed alerts
│   │   └── Detectors/           # Pluggable detection rules
│   ├── cache/                   # In-memory caches (detectors, dashboard)
│   ├── dataBases/                # MongoDB & Redis connections
│   ├── middlewares/              # Auth check & request validators
│   ├── models/                   # Mongoose schemas (Alert, Detector, User, Dashboard)
│   ├── services/                 # Business logic (alerts, dashboard, sockets, logging...)
│   └── scripts/                  # Admin CLI scripts (add user/detector, redis start/stop)
└── frontend/
    └── src/
        ├── App.jsx                # Main authenticated shell (sidebar + views)
        ├── Decider.jsx            # Auth gate: Login vs App
        ├── socket.js               # Socket.IO client instance
        ├── login/                  # Login screen
        ├── pages/                  # Dashboard, Live Alerts, All Logs, Management, Profile
        └── components/             # Reusable UI (StatCard, ProgressBar, AlertBar, etc.)
```

## Detection Engine

Detectors are plain async functions that receive the incoming `data` event and the aggregated Redis `summary` for that IP, and return an alert object (or `null`). Detection rules are stored in MongoDB (`Detector` model) and cached in memory for fast lookups; toggling a detector or editing its rules through the **Management** page updates the DB and instantly refreshes the cache.

| Detector                          | Triggers on                                              | Risk     |
| ---------------------------------- | --------------------------------------------------------- | -------- |
| Brute Force Detector                | Excessive login attempts / failed logins from one IP      | High     |
| Credentials Fuzzing Detector        | Repeated failed attempts followed by a success             | High     |
| Automation Tool Detector            | Known scanner/tool signatures in the User-Agent header     | High     |
| Web Enumeration Detector            | High volume of unique paths + 404 hits                     | Medium   |
| Subdomain Enumeration Detector      | High number of unique hosts probed from one IP             | Medium   |

Each detector de-duplicates alerts using a short-TTL Redis lock (`alert:<type>:<ip>`), so a sustained attack raises one alert per detection window instead of flooding the dashboard.

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (with replica set enabled — required for change streams)
- Redis / Valkey

### 1. Clone & install dependencies

```bash
git clone <repo-url>
cd SOC_dashboard

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

Create a `backend/.env` file:

```env
MONGO_URL=mongodb://localhost:27017/soc_dashboard
SESSION_SECRET=replace-with-a-strong-secret
DOCUMENTID=<mongodb id of the single Dashboard aggregate document>
```

### 3. Seed initial data

```bash
cd backend/scripts

# Create the analyst account used to log in
node AddUser.js "Jane Doe" jane@example.com StrongPass123 admin female day

# Seed the default detectors (run once)
node AddDetector.js
```

> Note: you'll also need to manually insert one `Dashboard` document in MongoDB and set its `_id` as `DOCUMENTID` in `.env` — this document holds the running alert/resolution totals.

### 4. Run the app

**Development** (frontend and backend separately):

```bash
# terminal 1
cd backend && node server.js

# terminal 2
cd frontend && npm run dev
```

**Production-style** (single server serving the built React app):

```bash
cd frontend && npm run build
cd ../backend && node server.js
```

Or use the bundled convenience script:

```bash
cd backend/scripts
bash runscript.sh
```

## API Reference

| Method | Endpoint                | Auth | Description                              |
| ------ | ------------------------ | ---- | ----------------------------------------- |
| POST   | `/logs`                   | —    | Ingest a raw security event               |
| POST   | `/api/login`               | —    | Analyst login (rate-limited)              |
| POST   | `/api/me`                   | —    | Check current session                     |
| GET    | `/pre-fetch-dashboard`      | ✅   | Initial dashboard stats snapshot          |
| GET    | `/pre-fetch-logs`           | ✅   | Initial open-alerts snapshot              |
| GET    | `/api/profile`               | ✅   | Analyst profile + recently closed alerts  |
| GET    | `/api/detectordata`          | ✅   | Current detector configuration            |
| POST   | `/api/update/alert`          | ✅   | Assign/close an alert                     |
| POST   | `/api/update/detector`       | ✅   | Toggle/edit a detector's rules            |
| GET    | `/ping`                       | ✅   | Health check                              |

Real-time events (Socket.IO): `new-alert`, `dashboardUpdate`, `socClients`.

## Roadmap Ideas

- Move `scripts/` into an independent, standalone tooling package
- Add automated test coverage for the detection engine
- Support multi-tenant/team-based dashboards

## License

This project is licensed under the [MIT License](./LICENSE).
