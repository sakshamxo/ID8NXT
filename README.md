# Service health

## Run it

Run these commands from the repository root with Node.js ≥ 22.14.

```sh
npm install
npm start
```

Open [localhost:3000](http://localhost:3000). Run `npm test` in another terminal.

## What the page tells you

The October 2026 snapshot ranks eight services and flags **search** as worsening since Oct 21.
Comparing Oct 17–23 with Oct 24–30, its error rate rose from **0.84% to 2.70%** and its median daily p95 rose from **264 to 1,102 ms**.
Search traffic fell 2.58% while matched traffic across all services stayed flat (+0.009%).

## Data issues and what I did

Row numbers start at zero before sorting. See the [full audit](ANALYSIS.md).

| Row     | Problem                                                     | Handling                                  | Why                                                          |
| ------- | ----------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| 37      | media-resize p95 missing Oct 5                              | Excluded only p95                         | Zero would imply faster responses.                           |
| 66      | search spend −$130.28 on Oct 9                              | Withheld only the cost                    | The credit is unconfirmed.                                   |
| 90      | Exact copy of payments-api row 89                           | Kept 89 once                              | Avoids double-counting traffic, errors and spend.            |
| 113     | auth-api p95 missing Oct 15                                 | Excluded only p95                         | Requests, errors and spend remain usable.                    |
| 151     | `Payments-API` collides with payments-api row 146 on Oct 19 | Quarantined 151 and kept 146              | The values fit web-gateway, but the identity is unconfirmed. |
| Missing | No web-gateway row on Oct 19                                | Left a gap and excluded the unmatched day | Missing data cannot establish an outage.                     |
| 200–203 | Oct 26 appears before Oct 25                                | Sorted a copy by date                     | Keeps trends chronological and source indices intact.        |

## How the numbers work

**Error rate** = 100 × sum(errors) / sum(requests) on rows with both counts. **Median daily p95** uses one service’s daily readings. The peak card shows the highest daily p95, never an average across services.

Cards show up to seven days of observed values. Changes pair valid readings for the same service and weekday one week apart. This matters because weekend traffic drops 41%. Ranges under 14 days show no weekly comparison.

The [worsening rule](packages/shared/src/policy.ts) requires six or more valid pairs, at least four worse days and a weekly increase of at least 50% for the same metric. The increase must also reach 0.25 percentage points for error rate or 100 ms for median daily p95. Either metric can trigger the flag.

## Architecture

- `packages/shared` contains Zod schemas, cleaning, metrics and ranking.
- `apps/api` uses Express 5 to clean the snapshot once at startup and serve `GET /api/usage`, `/healthz` and the built site.
- `apps/web` uses Vite, React, strict TypeScript and Tailwind CSS.
- TanStack Query caches API responses. URL parameters hold services, dates and search. React holds temporary UI state.
- Vitest, Supertest and Testing Library cover calculations, API and UI. GitHub Actions runs lint, typecheck, tests and build.

## Security and ops

Zod validates configuration, filters and API responses. Errors use `{ error: { code, message, requestId } }`. Pino logs request IDs. Helmet sets security headers. The API allows 120 requests per IP per minute per process by default.

Keep `TRUST_PROXY=0` for direct connections so forged forwarding headers cannot bypass the limit. Set `TRUST_PROXY=1` only on Vercel. There’s no built-in login. Use company SSO in production.

## Where I stopped and what I'd change next

- This is a historical snapshot. I’d check deployments and dependencies around Oct 21 to investigate the cause.
- I’d confirm rows 66 and 151 with the source owners before changing totals.
- I’d shorten chart labels and test the daily descriptions with a screen reader.

## How I used Codex

TODO
