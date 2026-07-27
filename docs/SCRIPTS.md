# Admin Scripts

All scripts live in `backend/scripts/` and are standalone CLI tools — they are **not** imported by `server.js` and must be run manually with `node`. Each connects to MongoDB itself using `MONGO_URL` from `backend/.env`.

> Per `scripts/note.md`, this folder is a candidate to be split out into its own independent project/folder in the future, and is intentionally excluded from the main app's runtime imports.

## `AddUser.js` — create an analyst account

**Usage**

```bash
node AddUser.js <name> <email> <password> <role> <gender> <shift>
```

**Example**

```bash
node AddUser.js "Jane Doe" jane@example.com StrongPass123 admin female day
```

What it does:

1. Connects to MongoDB via `MONGO_URL`.
2. Hashes the password with `bcrypt` (12 salt rounds).
3. Inserts a new `User` document with the given `name`, `email`, `passwd` (hash), `role`, `gender`, and `shift`.
4. Logs the outcome via the shared `logger`.

This is currently the **only** way to create analyst accounts — there is no self-service signup route.

## `AddDetector.js` — seed the default detection rules

**Usage**

```bash
node AddDetector.js
```

Inserts the five built-in `Detector` documents (Automation Tool, Brute Force, Credentials Fuzzing, Subdomain Enumeration, Web Enumeration) with their default thresholds — see [DETECTION_ENGINE.md](./DETECTION_ENGINE.md) for the exact rule values.

⚠️ **Run this once.** Running it again will insert duplicate detector documents (same `name`, different `_id`), which will confuse `detectorConfig` lookups by name. If you need to change defaults after the fact, either:

- Edit the documents directly in MongoDB, or
- Use the Management page in the UI (`POST /api/update/detector`), or
- Delete the existing `detectors` collection and re-run the script.

To add or remove a detector definition, edit the `detectors` array inside the script before running it (see [DETECTION_ENGINE.md § Adding a new detector](./DETECTION_ENGINE.md#adding-a-new-detector) for the full workflow of also wiring it into the router).

## `startRedisDB.sh` / `stopRedisDB.sh`

Thin wrappers around `systemctl` for a locally-installed **Valkey** (Redis-compatible) service:

```bash
sudo bash startRedisDB.sh   # systemctl start valkey
sudo bash stopRedisDB.sh    # systemctl stop valkey
```

If you're using vanilla Redis instead of Valkey, adjust the service name in these scripts, or start Redis however your platform normally does (`redis-server`, Docker, etc.).

## `runscript.sh` — one-shot local bring-up

```bash
bash runscript.sh
```

Runs, in order:

1. `startRedisDB.sh` (requires sudo)
2. `npm run build` in `frontend/` (production build)
3. `node server.js` in `backend/`

Intended as a convenience script for spinning up the whole stack on a single machine (e.g. a small VM or a demo box) rather than a full production deployment pipeline. Reminder printed by the script: make sure you've run `AddUser.js` at least once before trying to log in.
