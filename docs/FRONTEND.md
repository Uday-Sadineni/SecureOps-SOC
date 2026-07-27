# Frontend

The frontend is a single-page React app (React 19 + Vite) that authenticates against the backend, then renders a tab-based analyst console with live, socket-driven data.

## App shell & routing

There's no `react-router` — navigation is a simple state switch:

```
main.jsx
  └─ Decider.jsx        (auth gate)
       ├─ Login.jsx      (shown when unauthenticated)
       └─ App.jsx         (shown when authenticated)
            └─ SideBar + one active page (DashboardView | LiveAlertsView | AllLogsView | ProfileView | Management)
```

- **`Decider.jsx`** calls `POST /api/me` on mount to check for a valid session cookie, then lazy-loads either `Login` or `App` with `React.lazy`/`Suspense`.
- **`App.jsx`** owns the `active` view name in state and renders every page `<div>` at once, toggling `display: block/none` based on which is active (so socket subscriptions in each page don't get torn down when switching tabs... except they do unmount their `useEffect` cleanup only when the component itself unmounts, which doesn't happen here — all pages stay mounted for the app's lifetime). It also opens the Socket.IO connection (`socket.connect()`) once the shell mounts, and disconnects on unmount.
- **`SideBar.jsx`** renders the nav buttons, polls `GET /ping` every 10 seconds to detect an expired session (calling `setAuth(false)` to bounce back to Login), and shows a live "SIEM Connected" indicator.

## Pages (`src/pages/`)

| Page | Purpose | Data sources |
| --- | --- | --- |
| `DashboardView.jsx` | Landing view: stat cards (live alerts, resolved, in progress, analysts online, resolved rate), alert-breakdown progress bar, resolved-status bar, and the 5 most recent alerts | `GET /pre-fetch-dashboard` once, then `dashboardUpdate` / `new-alert` / `socClients` socket events |
| `LiveAlertsView.jsx` | Full list of currently open alerts with severity filtering (ALL/CRITICAL/HIGH/MEDIUM/LOW) and a detail/triage panel | `GET /pre-fetch-logs` once, then `new-alert` socket events; triage via `AlertDetails` → `POST /api/update/alert` |
| `AllLogsView.jsx` | Rolling feed (last 50) of structured backend log lines | `new-log` socket events only |
| `Management.jsx` | Lists all detectors with active/inactive state and lets an analyst edit thresholds | `GET /api/detectordata` once; edits via `DetectionDetails` → `POST /api/update/detector` |
| `ProfileView.jsx` | The logged-in analyst's info, performance breakdown, and recent activity | `GET /api/profile` once |

## Reusable components (`src/components/`)

| Component | Role |
| --- | --- |
| `sideBar.jsx` | Left navigation + connection heartbeat |
| `StatCard.jsx` | Colored KPI card (title, number, description, icon) |
| `PulsingDot.jsx` | Small animated "live" indicator dot used in page headings |
| `progressBar.jsx` | Stacked severity breakdown bar (critical/high/medium/low) |
| `statusBar.jsx` | Two-value comparison bar (e.g. resolved vs. in-progress, true vs. false) |
| `alertBar.jsx` | One row in an alert list; opens `alertDetails` on click |
| `alertDetails.jsx` | Modal/overlay for viewing and triaging a single alert (assign, close, add report) |
| `badge.jsx` | Severity pill (color-coded by `critical`/`high`/`medium`/`low`) |
| `logBar.jsx` | One row in a log list (timestamp, level, comment, category) |
| `DetectionRule.jsx` | One row in the Management detector list |
| `detectionDetails.jsx` | Modal for viewing/editing a detector's active state and rules |

Each component/page has a matching stylesheet under a local `css/` folder (e.g. `components/css/StatCard.css`), imported directly by the component.

## Real-time data flow

`src/socket.js` exports a single shared Socket.IO client instance:

```js
export const socket = io({ withCredentials: true, autoConnect: false });
```

- Connection is deferred (`autoConnect: false`) and started explicitly by `App.jsx` after the analyst is authenticated, since the server rejects unauthenticated socket handshakes.
- Every page that needs live data subscribes to specific events in a `useEffect`, and always unsubscribes (`socket.off(...)`) in the cleanup function — standard React + Socket.IO hygiene to avoid duplicate handlers across re-renders.

| Page | Socket events consumed |
| --- | --- |
| `DashboardView` | `new-alert`, `dashboardUpdate`, `socClients` |
| `LiveAlertsView` | `new-alert` |
| `AllLogsView` | `new-log` |
| `Management` / `ProfileView` | none (fetch-once) |

## Auth flow in the UI

1. `Decider` checks `/api/me`. If unauthenticated, it renders `Login`.
2. `Login.jsx` posts credentials to `/api/login`; on success it calls `setIsAuth(true)`, which swaps `Decider` over to rendering `App`.
3. `App` connects the socket and renders the shell. `SideBar`'s 10-second `/ping` poll is the mechanism that detects session expiry mid-session and forces a return to `Login` (`setAuth(false)`).

## Build & tooling

- **Vite** (`vite.config.js`) for dev server and production bundling (`npm run build` outputs to `frontend/dist`, which `server.js` serves statically).
- **ESLint** (`eslint.config.js`) with the React Hooks and React Refresh plugins.
- No global state library (Redux/Zustand/Context) is used — state is local to each page/component, with the Socket.IO client as the only cross-cutting shared resource.
