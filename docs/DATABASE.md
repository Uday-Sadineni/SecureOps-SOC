# Database Reference

The system uses **MongoDB** for durable storage (and change-stream-driven real-time updates) and **Redis** for ephemeral counters, detection de-duplication locks, and session storage.

## MongoDB

> ⚠️ MongoDB **must run as a replica set** (a single-node replica set is fine for local dev) because `alertService.js` and `dashboardService.js` open change streams on the `Alert` and `Dashboard` collections — change streams are not available on a standalone `mongod`.

### `Alert` (`models/alert.model.js`)

One document per raised alert.

| Field | Type | Description |
| --- | --- | --- |
| `type` | String | Alert name, e.g. `"Brute Forcing Login"` |
| `ip` | String | Source IP that triggered the alert |
| `score` | String | Severity: `critical` \| `high` \| `medium` \| `low` (used as a dynamic key in dashboard `$inc`, e.g. `highAlerts`) |
| `isopen` | Boolean | `true` while unresolved; flipped to `false` on close |
| `timestamp` | Date | When the alert was created |
| `assignedTo` | String | `"<analyst email>"`, `"L2 Group"`, or `"Admin"` |
| `closedBy` | String | Email of the analyst who closed it |
| `timeEllipsed` | Date | Timestamp of the last status change |
| `report` | String | Free-text analyst notes / triage report |

### `Detector` (`models/detector.model.js`)

One document per detection rule; drives both the detection engine and the Management UI.

| Field | Type | Description |
| --- | --- | --- |
| `no` | Number | Display order/index |
| `name` | String | Unique display name — **used as the lookup key** in the in-memory `detectorConfig` cache |
| `lastEdited` | Date | Last time the rule/state was changed |
| `lastEditedBy` | String | Who changed it |
| `canEdit` | String | Role permitted to edit (currently informational) |
| `isActive` | Boolean | Whether the detector runs at all |
| `rules` | Mixed | Arbitrary threshold object, shape is detector-specific (see [DETECTION_ENGINE.md](./DETECTION_ENGINE.md)) |
| `report` | String | Notes from the last edit/review |

### `User` (`models/user.model.js`)

Analyst accounts, also used for the profile view's performance stats.

| Field | Type | Description |
| --- | --- | --- |
| `name` | String | Display name |
| `email` | String | Login identifier |
| `passwd` | String | bcrypt hash |
| `role` | String | e.g. `admin`, `analyst` |
| `gender` | String | Used for profile display |
| `shift` | String | Shift label (e.g. `day`, `night`) |
| `critical` / `high` / `medium` / `low` | Number | Count of alerts closed by this analyst per severity (drives the profile's progress bar) |
| `true` / `false` | Number | Count of alerts this analyst marked as true/false positives |

### `Dashboard` (`models/dashboard.model.js`)

A **singleton** aggregate document — its `_id` is stored in the `DOCUMENTID` environment variable, and it's the only document ever read/written in this collection.

| Field | Type | Description |
| --- | --- | --- |
| `totalAlerts` | Number | Currently open alerts |
| `criticalAlerts` / `highAlerts` / `mediumAlerts` / `lowAlerts` | Number | Open alerts by severity |
| `resolved` | Number | Total alerts resolved all-time |
| `inProgress` | Number | Alerts currently assigned/being worked |
| `avgResponse` | Number | Average response time (not currently populated by any service) |

You must create this document once (manually or via `mongosh`) and record its `_id` in `.env` before the app can serve dashboard stats. Example:

```js
db.dashboards.insertOne({
  totalAlerts: 0, criticalAlerts: 0, highAlerts: 0, mediumAlerts: 0, lowAlerts: 0,
  resolved: 0, inProgress: 0, avgResponse: 0,
});
```

## Redis

Redis plays three distinct roles. Keys are not namespaced by app name, so keep the Redis instance dedicated to this app (or use a dedicated DB index).

### 1. Per-IP event counters (`dataBases/redisDB.js`)

Key: `ip:<ip>` — a Redis **hash**, TTL 300s (renewed only on first write, so a burst of activity has a 5-minute detection window).

| Field | Set by event type | Notes |
| --- | --- | --- |
| `login` | `login` | Incremented |
| `failedLogin` | `failedLogin` | Incremented |
| `successLogin` | `successLogin` | Incremented |
| `reqs` | `reqs` | Incremented |
| `uniquePathReqs` | `uniquePathReqs` | Incremented |
| `hit404Reqs` | `hit404Reqs` | Incremented |
| `userAgent` | `userAgent` | Overwritten (`hSet`, not incremented) |
| `uniqueHosts` | `uniqueHosts` | Incremented |

### 2. Per-user credential counters

Key: `user:<user>` — a Redis hash.

| Field | Set by event type |
| --- | --- |
| `failedAttempts` | `failedAttempts` |
| `loginSuccess` | `loginSuccess` |

### 3. Detector de-duplication locks

Key pattern: `alert:<detector>:<ip>` — a simple string set with `NX` (only-if-not-exists) so each detector fires at most once per IP per TTL window.

| Key prefix | TTL |
| --- | --- |
| `alert:bruteforce:<ip>` | 1200s |
| `alert:credsfuzzing:<ip>` | 1200s |
| `alert:automation:<ip>` | 1800s |
| `alert:webenumeration:<ip>` | 1200s |
| `alert:subdomainemu:<ip>` | 1200s |

### 4. Session store

`connect-redis` stores Express sessions under its default `sess:<sid>` prefix, with a max age of 1 hour (`cookie.maxAge = 3600000` in `server.js`).

## In-memory caches (not persisted)

These live purely in the Node.js process and are rebuilt from MongoDB on boot (or on relevant mutations):

- `detectors.cache.js` → `detectorConfig` object, keyed by `Detector.name`.
- `dashboard.cache.js` → `dashboardData` object, a live mirror of the singleton `Dashboard` document, mutated incrementally by change-stream callbacks.
