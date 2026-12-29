# Time Tracker client

React + TypeScript + Vite UI for the Time Tracker API.

## Configuration

Copy `.env.example` to `.env`:

- `VITE_API_URL` — API origin
- `VITE_APP_TIMEZONE` — IANA timezone for civil days and display (default `America/Bogota` in development)
- `VITE_USE_API_GAPS` — set `true` when the API implements the live endpoints
- `VITE_WS_URL` — optional websocket URL

`VITE_APP_TIMEZONE` must match `APP_TIMEZONE` on the API.

Date handling rules: [docs/date-and-time.md](docs/date-and-time.md).

## Scripts

```bash
npm run dev
npm run build
npm test
```
