# Robot Fleet Management Dashboard

Real-time robot fleet monitoring dashboard with live telemetry, battery health alerts, 6-hour historical charts, and buffered frontend event logging.

## Overview

This project extends the Symbotic starter kit into a full-stack fleet management system:

| Question | Scope |
|----------|-------|
| **Q1** | Backend WebSocket handler — parse, validate, persist telemetry to MongoDB, broadcast to dashboards |
| **Q2** | Live dashboard with online/offline status and low/critical battery alerts |
| **Q3** | Robot detail page with 6-hour historical charts and realtime updates |
| **Q4** | LogController integration, in-memory event buffer, 30-minute flush to `POST /api/logs` |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js 20, uWebSockets.js |
| Frontend | Next.js 15, React 18, TypeScript, Ant Design, Recharts |
| Database | MongoDB (Mongoose) |
| Testing | Node `--test` (backend), Vitest (frontend) |

## Architecture

```text
Robot Simulator
      │  WebSocket /robots
      ▼
uWebSockets.js Backend ──► MongoDB
      │                        ├── telemetries (per message)
      │                        └── log_batches (per flush)
      │  WebSocket /dashboard
      ▼
Next.js Frontend
      ├── Dashboard (live cards, alerts, search)
      └── Robot Detail (6h charts + live merge)

Frontend events ──► log buffer ──► POST /api/logs (every 30 min)
```

**Backend modules** follow a layered pattern: `controller → validator → service → repository`.

**Frontend logging** keeps business events separate from the third-party `LogController` component (`frontend/src/utils/LogController.tsx` — internal implementation not modified).

## Getting Started

### Prerequisites

- **Node.js** 20.x (`backend/package.json` engines: `>=20 <21`)
- **MongoDB** running at `mongodb://localhost:27017`

### Install

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### Run (four terminals)

```bash
# 1. MongoDB (example with Docker)
docker run -d -p 27017:27017 mongo:7

# 2. Backend API + WebSocket server (port 8080)
cd backend && npm start

# 3. Robot simulator (connects to ws://localhost:8080/robots)
cd backend && npm run simulator

# 4. Frontend (port 3000)
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Location | Default | Purpose |
|----------|----------|---------|---------|
| `PORT` | backend | `8080` | HTTP + WebSocket port |
| `WEBSOCKET_URL` | frontend | `ws://localhost:8080/dashboard` | Dashboard WebSocket URL |
| `NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS` | frontend `.env.local` | `1800000` (30 min) | Log flush interval for local testing (min `1000`) |

Frontend API calls are proxied to the backend via `next.config.js` rewrites (`/api/*` → `http://localhost:8080/api/*`).

Copy `frontend/.env.example` to `frontend/.env.local` for local overrides.

## Testing

```bash
# Backend unit tests (telemetry validation, history, logs)
cd backend && npm test

# Frontend unit tests (alerts, telemetry merge, log batching)
cd frontend && npm test

# Frontend lint
cd frontend && npm run lint
```

## Features

### Q1 — Telemetry Pipeline

1. Simulator sends JSON telemetry every second on `ws://localhost:8080/robots`
2. Backend validates payload (types, ranges, ISO timestamp)
3. Valid records are saved to MongoDB `telemetries`
4. Dashboard clients on `ws://localhost:8080/dashboard` receive `robot_update`, `robot_connected`, `robot_disconnected`

Invalid telemetry is logged and rejected without crashing the WebSocket handler.

### Q2 — Live Dashboard

- Robot cards show: status, battery %, WiFi (dBm), charging, temperature, memory
- **Online/offline** is driven by WebSocket connect/disconnect events from the simulator (not a client-side timeout)
- **Search** by robot ID (case-insensitive substring filter)
- **Low battery alert** (warning): battery &lt; 20% and not charging — shown once per episode
- **Critical battery alert** (error): same condition for **5+ consecutive minutes** — shown once per episode
- Alerts reset when battery ≥ 20% or robot starts charging

### Q3 — Robot Detail & Charts

- Navigate via robot card click → `/robots/:robotId`
- Loads last **6 hours** of telemetry via REST
- Charts for all metrics: Battery, WiFi, Temperature, Memory, Charging
- New WebSocket telemetry is merged into the series; points older than 6 hours are trimmed on the client

### Q4 — Event Logging

Frontend events are buffered in memory and flushed every **30 minutes** to `POST /api/logs`. Each request body must be **≤ 64 KB** (UTF-8 bytes). Large buffers are split into multiple batches before send.

**Instrumented events:**

| Event | Trigger |
|-------|---------|
| `robot_row_click` | Click robot card |
| `robot_detail_open` | Open detail page |
| `back_to_dashboard` | Back link on detail page |
| `reconnect_click` | Reconnect button |
| `input_change` | Robot search field change |
| `websocket_dashboard_update` | Dashboard WS telemetry (throttled 5s) |
| `websocket_detail_update` | Detail page WS telemetry (throttled 5s) |
| `alert_displayed` | Low or critical battery notification |

Each event name has an **independent numeric counter** (`count` field in the log entry).

## API Documentation

### `GET /api/robots/:robotId/history`

Returns telemetry points for a robot within a time window.

**Query parameters**

| Param | Type | Default | Range |
|-------|------|---------|-------|
| `hours` | number | `6` | `1`–`24` |

**Example**

```bash
curl "http://localhost:8080/api/robots/ROBOT_001/history?hours=6"
```

**Response `200`**

```json
{
  "robotId": "ROBOT_001",
  "hours": 6,
  "from": "2026-08-27T07:30:00.000Z",
  "to": "2026-08-27T13:30:00.000Z",
  "points": [
    {
      "robotId": "ROBOT_001",
      "batteryPercentage": 85.5,
      "wifiSignalStrength": -45,
      "isCharging": false,
      "temperature": 42.3,
      "memoryUsage": 67,
      "timestamp": "2026-08-27T13:00:00.000Z"
    }
  ]
}
```

**Errors:** `400` invalid `robotId` or `hours`; `500` persistence failure.

---

### `POST /api/logs`

Persists a frontend log batch. Request body must not exceed **64 KB** (raw UTF-8 bytes).

**Request body**

```json
{
  "sessionId": "uuid",
  "sentAt": "2026-08-27T13:30:00.000Z",
  "events": [
    {
      "event": "robot_row_click",
      "count": 3,
      "timestamp": "2026-08-27T13:00:00.000Z",
      "robotId": "ROBOT_001",
      "metadata": { "optional": "small" }
    }
  ]
}
```

**Response `201`**

```json
{
  "ok": true,
  "id": "...",
  "receivedAt": "2026-08-27T13:30:01.000Z"
}
```

**Errors:** `400` invalid schema; `413` payload too large; `500` persistence failure.

**CORS:** `OPTIONS /api/logs` supported for preflight.

## WebSocket

| Endpoint | Client | Direction | Message types |
|----------|--------|-----------|---------------|
| `ws://localhost:8080/robots` | Simulator | → server | Telemetry JSON (see below) |
| `ws://localhost:8080/dashboard` | Frontend | ← server | `robot_update`, `robot_connected`, `robot_disconnected` |

**Simulator telemetry payload** (one message per second per robot):

```json
{
  "robotId": "ROBOT_001",
  "batteryPercentage": 85.5,
  "wifiSignalStrength": -45,
  "isCharging": false,
  "temperature": 42.3,
  "memoryUsage": 67,
  "timestamp": "2026-08-27T13:00:00.000Z"
}
```

**Dashboard broadcast example:**

```json
{
  "type": "robot_update",
  "robotId": "ROBOT_001",
  "data": { "...telemetry fields...", "status": "online" }
}
```

## Database Schema

**Database:** `robot-fleet` at `mongodb://localhost:27017/robot-fleet`

### Collection: `telemetries`

One document per valid telemetry message.

| Field | Type | Notes |
|-------|------|-------|
| `robotId` | string | Required, indexed |
| `batteryPercentage` | number | 0–100 |
| `wifiSignalStrength` | number | -100–0 dBm |
| `isCharging` | boolean | |
| `temperature` | number | °C |
| `memoryUsage` | number | 0–100 |
| `timestamp` | Date | ISO source from simulator |

**Index:** `{ robotId: 1, timestamp: -1 }` — supports history queries by robot and time range.

> Telemetry is stored indefinitely. The 6-hour window applies to API queries and chart display only.

### Collection: `log_batches`

One document per successfully received log batch.

| Field | Type | Notes |
|-------|------|-------|
| `sessionId` | string | Frontend session UUID |
| `sentAt` | Date | Client send time |
| `receivedAt` | Date | Server receipt time |
| `events` | array | Complete batch of log events |

**Index:** `{ receivedAt: -1 }`

**Inspect logs:**

```bash
mongosh mongodb://localhost:27017/robot-fleet --eval 'db.log_batches.find().sort({receivedAt:-1}).limit(3).pretty()'
```

## Alert Rules

Implemented in `frontend/src/lib/evaluate-battery-alerts.ts` as a pure state machine per robot.

| Alert | Condition | Severity | Message |
|-------|-----------|----------|---------|
| Low battery | `battery < 20%` AND `!isCharging` | Warning | `Robot {ID} is low battery!` |
| Critical battery | Low condition holds for **≥ 5 minutes** | Error | `Robot {ID} will be shut down soon!` |

**Reset** when `battery ≥ 20%` OR `isCharging === true`.

Each alert fires **once per episode** until reset. The 5-minute critical timer uses **frontend receipt time** (`Date.now()`), not the simulator timestamp.

## Q4 Logging — Details

### Data flow

```text
UI event → trackEvent() → counter + in-memory buffer
                ↓
        setInterval (30 min default)
                ↓
        splitIntoBatches (≤ 60 KB safe limit per batch)
                ↓
        POST /api/logs → MongoDB log_batches
```

- Failed POST: events retained in buffer, retried on next flush
- Successful POST: sent events removed from buffer
- `LogController` mounted in root layout for `connectionId` / `sessionId` only; app events use a separate logging layer

### Local E2E testing (faster flush)

```bash
cd frontend
cp .env.example .env.local   # set NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS=10000
npm run dev
```

Restart the dev server after changing `.env.local`. Trigger UI events, wait for the interval, then check Network for `POST /api/logs` or query MongoDB (see above).

> Logs are buffered in memory — they do not appear in the browser console immediately.

### LogController dev UI

Set `localStorage.dev = 'true'` in the browser to show the third-party `LogController` dev slot. Logging and flush work without dev mode.

## Technical Considerations

- **Separation of concerns:** Backend uses controller/validator/service/repository modules; frontend separates hooks, services, and pure alert/merge utilities.
- **Validation before persistence:** Both telemetry and log batches are validated on the server; oversized log bodies return HTTP 413.
- **UTF-8 byte batching:** Frontend measures `TextEncoder().encode(JSON.stringify(payload)).length`; batches target 60 KB with a 64 KB hard limit.
- **WebSocket lifecycle:** Dashboard clients are tracked in a `Set`; failed sends remove stale clients.
- **History window:** API and charts use a rolling 6-hour window; MongoDB retains all telemetry for potential future queries.
- **WS logging throttle:** Dashboard/detail update events are throttled to one log entry per 5 seconds per event name to avoid buffer flooding.
- **No polling:** Dashboard and detail pages rely on WebSocket push, not HTTP polling.

## Project Structure

```text
backend/
├── modules/
│   ├── telemetry/     # Q1 + history API
│   └── logs/          # Q4 POST /api/logs
├── websocket/         # uWS app, robot + dashboard sockets
├── http/              # REST route handlers
└── tests/

frontend/
├── src/
│   ├── app/           # Next.js pages (dashboard, robot detail)
│   ├── components/
│   ├── hooks/         # useRobotSocket, useRobotAlerts, …
│   ├── logging/       # Q4 buffer, batcher, flush service
│   ├── lib/           # alert state machine, telemetry merge
│   └── services/      # REST + log API clients
└── src/utils/
    └── LogController.tsx   # third-party — do not modify internals
```
