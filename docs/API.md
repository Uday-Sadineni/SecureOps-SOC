# API Reference

All routes are defined in `backend/server.js`. Unless noted otherwise, requests/responses are JSON and the client must send `credentials: "include"` so the session cookie is attached.

## Authentication

### `POST /api/login`

Authenticate an analyst and start a session. Rate-limited to **3 requests per 3 minutes per IP**.

**Body**

```json
{ "email": "jane@example.com", "password": "StrongPass123" }
```

**Responses**

| Status | Body | Meaning |
| --- | --- | --- |
| `200` | `{ "message": "Login Done!" }` | Success — sets a session cookie |
| `400` | `{ "error": "Invalid input" }` | Failed Zod validation (bad email format / password too short) |
| `401` | — | Wrong email/password |
| `429` | `{ "error": "Too many attempts, ativity logged" }` | Rate limit exceeded |

### `POST /api/me`

Check whether the current session cookie is valid. Used on app load to decide whether to show the Login screen or the dashboard.

**Responses**: `200 { "user": "<email>" }` or `401`.

### `GET /ping`

Lightweight authenticated heartbeat (polled every 10s by the sidebar) used to detect an expired session and drop the analyst back to the login screen. Requires a valid session; returns `200 true`.

## Data fetching (all require an authenticated session)

| Method | Endpoint | Description | Response shape |
| --- | --- | --- | --- |
| GET | `/pre-fetch-dashboard` | Snapshot of aggregate stats for the Dashboard view | `Dashboard` document (see [DATABASE.md](./DATABASE.md)) |
| GET | `/pre-fetch-logs` | All currently open alerts, for the Live Alerts view | `Alert[]` where `isopen: true` |
| GET | `/api/profile` | The logged-in analyst's profile plus their 5 most recently closed alerts | `{ profile: User, logs: Alert[] }` |
| GET | `/api/detectordata` | Current detector configuration (from cache) | `{ detectorConfig: { [name]: Detector } }` |

## Mutations (all require an authenticated session)

### `POST /api/update/alert`

Assign, close, or add a report to an alert. Also drives the aggregate `Dashboard` update indirectly via the MongoDB change stream.

**Body**

```json
{
  "id": "<alert _id>",
  "isClosed": true,
  "assignTo": "me",
  "report": "Confirmed false positive, source IP is an internal scanner."
}
```

- `assignTo` is one of `"me"` (assigns to the logged-in analyst), `"l2"` (assigns to `"L2 Group"`), or anything else (assigns to `"Admin"`).
- `isClosed` toggles `isopen` to its inverse and records `closedBy` if closing.

**Response**: `200 { "message": "Updated successfully" }`

### `POST /api/update/detector`

Toggle a detector on/off and/or attach an edit report. Immediately refreshes the in-memory detector cache.

**Body**

```json
{ "id": "<detector _id>", "isActive": false, "report": "Disabled during maintenance window" }
```

**Response**: `200 "updating"`

## Ingestion

### `POST /logs`

The entry point for all monitored systems / log shippers. **No authentication** — this endpoint is meant to be called by trusted internal collectors, so put it behind a firewall/VPN or add your own auth if exposing it externally.

**Body** (validated with Zod — see `middlewares/validator.js`)

```json
{
  "ip": "203.0.113.42",
  "type": "failedLogin",
  "user": "jdoe",
  "userAgent": "Mozilla/5.0 ..."
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `ip` | ✅ | Must be a valid IPv4 or IPv6 address |
| `type` | ✅ | One of: `login`, `failedLogin`, `successLogin`, `reqs`, `uniquePathReqs`, `hit404Reqs`, `userAgent`, `uniqueHosts`, `failedAttempts`, `loginSuccess` |
| `user` | optional | Needed for `failedAttempts` / `loginSuccess` events |
| `userAgent` | optional | Needed for `userAgent` events |

**Responses**

| Status | Body |
| --- | --- |
| `200` | `"okay"` |
| `400` | `{ "error": "invalid logs" }` |

## Static / SPA

- `GET /*splat` — any route not matched above falls through to `frontend/dist/index.html`, letting the React app handle client-side view switching.
- Built frontend assets are served from `frontend/dist` via `express.static`.

## Socket.IO events

The client connects with `io({ withCredentials: true, autoConnect: false })` and calls `socket.connect()` after mount (see `frontend/src/socket.js` and `App.jsx`). The session cookie is validated server-side before the handshake completes (`ioAuthCheck` in `server.js`).

| Event | Direction | Payload | Description |
| --- | --- | --- | --- |
| `new-alert` | server → client | `Alert` document | Emitted whenever the `Alert` collection changes (insert/update/delete) |
| `dashboardUpdate` | server → client | `Dashboard` document | Emitted whenever the aggregate `Dashboard` document changes |
| `new-log` | server → client | `{ time, logTitle, logComment, managed }` | Every structured server log line, mirrored to the "All Logs" view |
| `socClients` | server → client | `{ count: number }` | Broadcast whenever a socket connects/disconnects; live "analysts online" counter |

There are currently no client → server events; the socket connection is used purely for server-push updates.
