# Detection Engine

The detection engine lives entirely in `backend/Engine/`. It's a small, deliberately simple pipeline: **normalize → route → detect → persist**.

## Pipeline

```
POST /logs
   │
   ▼
Normalizer.normalizer(data)
   ├─ updateRedis(data)      → increments/sets counters in Redis for data.ip
   └─ fetchSummary(data)     → reads the current Redis hash for data.ip
                                  │
                                  ▼
                            router.route(data, summary)
                                  │  looks up which detector group
                                  │  handles data.type
                                  ▼
                    runs every detector in that group
                    with (data, summary)
                                  │
                        alert objects returned (or null)
                                  ▼
                        serviceRoute(alerts)
                                  │
                                  ▼
                    alertService.updateData(alerts)
                                  │
                                  ▼
                        Alert.insertMany(...) in MongoDB
```

## Normalizer (`Engine/Normalizer.js`)

```js
async function normalizer(data) {
  await updateRedis(data);   // increments the Redis hash `ip:<ip>`
  await fetchSummary(data);  // reads that hash back and hands it to the router
}
```

`updateRedis` delegates to `dataBases/redisDB.js#updateData`, which increments the right field on `ip:<ip>` (or `user:<user>`) based on `data.type` — e.g. `failedLogin`, `reqs`, `uniquePathReqs`, `userAgent`, etc. The hash gets a 5-minute TTL (`EX 300`) the first time it's created, so counters naturally decay and don't grow unbounded.

## Router (`Engine/router.js`)

The router maps an incoming event **type** to a **detector group**, then runs every detector registered for that group against the current summary:

| Event type(s) | Detector group | Detectors run |
| --- | --- | --- |
| `login`, `failedLogin`, `successLogin` | `logins` | Brute Force Detector, Credentials Fuzzing Detector |
| `uniquePathReqs`, `hit404Reqs`, `reqs` | `reqs` | Web Enumeration Detector, Subdomain Enumeration Detector |
| `userAgent` | `userAgent` | Automation Tool Detector |
| `uniqueHosts` | `uniqueHosts` | Subdomain Enumeration Detector |
| anything else (e.g. `failedAttempts`, `loginSuccess`) | `creds` | Credentials Fuzzing Detector |

Every detector that fires appends its alert object to a list; if the list isn't empty, `serviceRoute` is invoked once with all of them.

## Detector contract

Every detector is an `async function(data, summary)` that:

1. Reads its own configuration from the in-memory `detectorConfig` cache (`cache/detectors.cache.js`), keyed by its display name (e.g. `detectorConfig["Brute Force Detector"]`).
2. Returns `null` immediately if `config.isActive` is `false`.
3. Compares fields on `summary` (the Redis counters for that IP) against `config.rules` thresholds.
4. If the threshold isn't met, returns `null`.
5. If it is met, attempts to acquire a **Redis lock** (`SET key "true" NX EX <ttl>`) to avoid raising duplicate alerts for the same IP within a detection window. If the lock already exists, returns `null`.
6. Otherwise, returns an alert object: `{ type, ip, risk, isopen: true }` (some detectors add extra fields like `username`).

### Built-in detectors

| Detector | File | Trigger condition | Lock key / TTL | Risk |
| --- | --- | --- | --- | --- |
| **Brute Force Detector** | `bruteForceDetector.js` | `login >= rules.login` OR (`failedLogin >= rules.failedLogin` AND `successLogin >= rules.successLogin`) | `alert:bruteforce:<ip>` / 1200s | High |
| **Credentials Fuzzing Detector** | `credsFuzzingDetector.js` | `failedAttempts >= rules.failedAttempts` AND `loginSuccess >= rules.loginSuccess` | `alert:credsfuzzing:<ip>` / 1200s | High |
| **Automation Tool Detector** | `automationToolDetector.js` | User-Agent contains a known scanner/tool signature (`hydra`, `nmap`, `nikto`, `nuclei`, `ffuf`, `gobuster`) | `alert:automation:<ip>` / 1800s | High |
| **Web Enumeration Detector** | `webEnumerationDetector.js` | `uniquePathReqs >= rules.uniquePathReqs` AND `hit404Reqs >= rules.hit404` | `alert:webenumeration:<ip>` / 1200s | Medium |
| **Subdomain Enumeration Detector** | `subDomainEmuDetector.js` | `uniqueHosts >= rules.uniqueHosts` | `alert:subdomainemu:<ip>` / 1200s | Medium |

Default thresholds (seeded by `scripts/AddDetector.js`):

| Detector | Rules |
| --- | --- |
| Automation Tool Detector | detects hydra / nmap / nikto / nuclei / ffuf / gobuster (all booleans, currently informational — the detector itself hardcodes the tool list) |
| Brute Force Detector | `login: 15`, `failedLogin: 10`, `successLogin: 1` |
| Credentials Fuzzing Detector | `failedAttempts: 10`, `loginSuccess: 1` |
| Subdomain Enumeration Detector | `uniqueHosts: 10` |
| Web Enumeration Detector | `uniquePathReqs: 15`, `hit404: 10` |

These thresholds — and each detector's active/inactive state — can be edited live from the **Management** page in the UI (`POST /api/update/detector`), which updates MongoDB and immediately reloads the in-memory cache via `loadDetectors()`.

## Service Route (`Engine/serviceRoute.js`)

A thin wrapper that hands the confirmed alert(s) to `services/alertService.js#updateData`, which bulk-inserts them into the `Alert` collection. Any failure here is caught and logged, not thrown — so a persistence error never crashes the ingest path.

## Adding a new detector

1. Create `backend/Engine/Detectors/myNewDetector.js` following the contract above:

   ```js
   const { client } = require("../../dataBases/redisDB");
   const { detectorConfig } = require("../../cache/detectors.cache.js");
   const { logger } = require("../../services/logger.js");

   async function myNewDetector(data, summary) {
     const config = detectorConfig["My New Detector"];
     if (!config.isActive) return null;

     if (!(summary.someField >= config.rules.someThreshold)) return null;

     const isRecorded = await client.set(`alert:mynew:${data.ip}`, "true", {
       NX: true,
       EX: 1200,
     });
     if (!isRecorded) return null;

     return { type: "My New Detection", ip: data.ip, risk: "medium", isopen: true };
   }

   module.exports = { myNewDetector };
   ```

2. Register it in `backend/Engine/router.js`: import it and add it to the relevant group in the `routes` map (or add a new group and update `detectDetectors`).
3. Seed its configuration document by adding an entry to the `detectors` array in `backend/scripts/AddDetector.js` and running that script once (or inserting the document manually into the `Detector` collection). The `name` field **must** match the string used to look it up in `detectorConfig`.
4. Restart the server (or trigger a `/api/update/detector` call) so the new detector config gets loaded into the cache.
5. Make sure the event `type` that feeds your detector's `summary` fields is being written by `Normalizer`/`redisDB.js#updateData` — add a new `case` there if you're introducing a brand-new counter.

## Extending event ingestion

If you need to track a new kind of raw event:

1. Add the new type to the `z.enum([...])` list in `middlewares/validator.js#logValidator`.
2. Add a `case` for it in `dataBases/redisDB.js#updateData` to decide how it's stored (increment a counter vs. set a field).
3. Map it to a detector group in `Engine/router.js#detectDetectors`.
