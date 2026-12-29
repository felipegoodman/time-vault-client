# Date and time contract

This application stores and transports **instants in UTC**. Calendar days used in filters are **civil days in the application timezone**.

The same IANA timezone must be set in both deployments:

| Process | Variable | Example |
|---------|----------|---------|
| API | `APP_TIMEZONE` | `America/Bogota` |
| Web client | `VITE_APP_TIMEZONE` | `America/Bogota` |

Changing only one of the two values will make pickers, reports, and analytics disagree.

## Concepts

| Concept | Format | Meaning |
|---------|--------|---------|
| Instant | `2026-12-29T20:15:00.000Z` | A point in time. Always UTC in the database, JSON, and entry writes. |
| Civil day | `2026-12-29` | A calendar day in `APP_TIMEZONE`. Used as `start_date` / `end_date`. |
| Today | civil date in `APP_TIMEZONE` | Used by API validation and calendar limits. Not the server OS date and not the browser timezone. |

```mermaid
flowchart LR
  Picker["Date pickers YYYY-MM-DD"] --> API["start_date end_date"]
  API --> Bounds["UTC instants for WHERE"]
  Bounds --> DB["TIMESTAMPTZ UTC"]
  DB --> JSON["JSON ISO-8601 Z"]
  JSON --> UI["format in APP_TIMEZONE"]
```

## Rules for new features

1. Persist and send instants as UTC ISO-8601 with `Z`.
2. Send date-range filters as `start_date` and `end_date` (`YYYY-MM-DD`) meaning civil days in the application timezone.
3. Convert those civil days to UTC bounds on the API with `civil_day_bounds_utc`. Do not treat `YYYY-MM-DD` as a UTC midnight unless `APP_TIMEZONE` is UTC.
4. Validate “not after today” with `today_in_app_tz()` on the API and `startOfAppToday()` on the client.
5. Format clocks, headings, CSV dates, and history grouping with `src/lib/time.ts` (`formatClock`, `appDayKey`, `formatAppDate`). Do not call `date-fns` `format(new Date(iso), …)` for business display.
6. Combine a picked civil day and a clock time with `combineAppDateTimeToUtc`.
7. Do not build report bounds from browser midnight (`toISOString()` of a local `Date`).
8. Do not validate a range by taking `.date()` of a client-supplied UTC instant.
9. Analytics day buckets must use the application timezone, not UTC `time_bucket` days.

## Where the helpers live

- API: `app/app_timezone.py`, `app/date_ranges.py`
- Client: `src/config/app-timezone.ts`, `src/lib/time.ts`

## Common failures

- Reports `422` with `end_date cannot be after today` after sending local end-of-day as UTC: the client sent an instant whose UTC date is the next day. Send `end_date=YYYY-MM-DD` instead.
- A chart day that does not match the history heading: the bucket used UTC while the UI used another zone.
- A picker that allows tomorrow: “today” was taken from the browser instead of `APP_TIMEZONE`.

## PR checklist

- Does the change use `app/app_timezone.py` or `src/lib/time.ts`?
- Is the value an instant (`…Z`) or a civil day (`YYYY-MM-DD`)?
- Are `APP_TIMEZONE` and `VITE_APP_TIMEZONE` still the same in the intended deploy?
