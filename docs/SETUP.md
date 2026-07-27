# Setup & Local Development

## Prerequisites

| Requirement | Notes |
| --- | --- |
| Node.js 18+ | Backend (Express 5) and frontend (Vite 8) both require a modern Node runtime |
| MongoDB | **Must run as a replica set** — `Alert` and `Dashboard` change streams require it. A single-node replica set works fine locally |
| Redis (or Valkey) | Used for event counters, detector de-dup locks, and session storage |

### Enabling a local single-node MongoDB replica set

If you're running MongoDB locally and it isn't already a replica set:

```bash
mongod --replSet rs0 --dbpath /path/to/data --bind_ip localhost
```

Then, in a `mongosh` shell connected to that instance:

```js
rs.initiate();
```

## 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 2. Configure environment variables

Create `backend/.env`:

```env
# MongoDB connection string (must point at a replica-set-enabled instance)
MONGO_URL=mongodb://localhost:27017/soc_dashboard?replicaSet=rs0

# Secret used to sign session cookies — use a long, random string
SESSION_SECRET=replace-with-a-strong-secret

# The _id of the single Dashboard aggregate document (see step 3)
DOCUMENTID=
```

| Variable | Used in | Purpose |
| --- | --- | --- |
| `MONGO_URL` | `dataBases/mangoDB.js`, `scripts/AddUser.js`, `scripts/AddDetector.js` | Mongoose connection string |
| `SESSION_SECRET` | `server.js` | Signs/verifies session cookies |
| `DOCUMENTID` | `cache/dashboard.cache.js`, `services/dashboardService.js` | Identifies the singleton `Dashboard` document |

Redis connects with `redis`'s default client options (`localhost:6379`) — no environment variable is currently read for it. If your Redis instance lives elsewhere, update `backend/dataBases/redisDB.js`'s `createClient()` call accordingly.

## 3. Seed initial data

### Create the singleton Dashboard document

Using `mongosh` (or any Mongo GUI), connect to your database and run:

```js
db.dashboards.insertOne({
  totalAlerts: 0,
  criticalAlerts: 0,
  highAlerts: 0,
  mediumAlerts: 0,
  lowAlerts: 0,
  resolved: 0,
  inProgress: 0,
  avgResponse: 0,
});
```

Copy the returned `_id` into `DOCUMENTID` in `backend/.env`.

### Add an analyst account

```bash
cd backend/scripts
node AddUser.js "Jane Doe" jane@example.com StrongPass123 admin female day
```

See [SCRIPTS.md](./SCRIPTS.md) for full argument details.

### Seed the default detectors

```bash
node AddDetector.js
```

⚠️ Only run this once — running it again duplicates all detector documents in MongoDB.

## 4. Run the app

### Development (hot-reloading frontend, separate ports)

```bash
# terminal 1 — backend on :3000
cd backend
node server.js

# terminal 2 — frontend dev server (Vite)
cd frontend
npm run dev
```

In this mode, requests from the Vite dev server to the API need CORS — the commented-out `cors()` block in `server.js` was used for this before the app moved to a single-server model; re-enable it (and the Socket.IO CORS options) if you keep frontend and backend on separate ports during development.

### Production-style (single origin)

```bash
cd frontend && npm run build     # outputs to frontend/dist
cd ../backend && node server.js  # serves API + static build on :3000
```

### Convenience script

```bash
cd backend/scripts
bash runscript.sh
```

This script starts Redis (`systemctl start valkey`, requires `sudo`), builds the frontend, and starts the backend — useful for a one-shot local run or a simple VM deployment.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `MongooseServerSelectionError` on boot | MongoDB isn't running, or `MONGO_URL` is wrong |
| Dashboard stats never update / `GET /pre-fetch-dashboard` errors | `DOCUMENTID` isn't set, or doesn't match an existing `Dashboard` document |
| No live alerts/dashboard updates ever arrive over sockets | MongoDB isn't running as a replica set — change streams silently fail to attach |
| Login always returns `401` | No `User` document exists yet — run `scripts/AddUser.js` |
| `429 Too many attempts` immediately | The login rate limiter (3 attempts / 3 min per IP) — wait, or restart the server to clear it in dev |
| Socket never connects / immediate `Unauthorized` error | Analyst isn't logged in yet — the Socket.IO handshake reuses the session cookie via `ioAuthCheck` in `server.js` |
| `ECONNREFUSED` to Redis | Redis/Valkey isn't running — see `scripts/startRedisDB.sh` |
