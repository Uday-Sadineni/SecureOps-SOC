# Documentation

Welcome to the SOC Dashboard documentation hub. This folder contains an in-depth breakdown of the system beyond what's in the top-level [`README.md`](../README.md).

| Doc | Description |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System design, component responsibilities, and data-flow diagrams |
| [DETECTION_ENGINE.md](./DETECTION_ENGINE.md) | How events are normalized, routed, and turned into alerts — plus how to add new detectors |
| [DATABASE.md](./DATABASE.md) | MongoDB collections/schemas and Redis key layout |
| [API.md](./API.md) | REST endpoint and Socket.IO event reference |
| [FRONTEND.md](./FRONTEND.md) | React app structure, pages, components, and real-time data flow |
| [SETUP.md](./SETUP.md) | Local environment setup, configuration, and troubleshooting |
| [SCRIPTS.md](./SCRIPTS.md) | Admin/CLI scripts for seeding users, detectors, and managing Redis |

## Reading order

If you're new to the project, read them in this order:

1. **[ARCHITECTURE.md](./ARCHITECTURE.md)** — get the big picture first.
2. **[SETUP.md](./SETUP.md)** — get it running locally.
3. **[DETECTION_ENGINE.md](./DETECTION_ENGINE.md)** and **[DATABASE.md](./DATABASE.md)** — understand how data moves and is stored.
4. **[API.md](./API.md)** and **[FRONTEND.md](./FRONTEND.md)** — understand how the UI consumes everything.
5. **[SCRIPTS.md](./SCRIPTS.md)** — day-2 operations (adding analysts, detectors, managing Redis).
