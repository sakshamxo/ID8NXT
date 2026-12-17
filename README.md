# ID8NXT service usage

The service health dashboard shows the priority decision, four weekly metrics, ranked services, daily trends and data quality for the October 1–30, 2026 historical snapshot. The API loads `data/service-usage.json` once at startup. There is no refresh, freshness check or built-in authentication. In production this internal tool would sit behind company SSO.

## Run locally

Use Node 22.14+ and npm. Run `npm ci` then `npm start` at the repository root. Open [Service health](http://localhost:3000). The start script builds shared, API and web, then serves the dashboard and API from one Express process on port 3000 by default. `apps/api/src/app.ts` exports the app without listening and statically imports the JSON for function bundling. The first and last observed dates define the query bounds at startup. The eight service names and regions are explicit configuration in `packages/shared/src/schema.ts`.

| Environment    | Default | Meaning                                 |
| -------------- | ------- | --------------------------------------- |
| PORT           | 3000    | Listener port                           |
| LOG_LEVEL      | info    | Pino log level or silent                |
| API_RATE_LIMIT | 120     | Requests per IP per window, per process |
| API_WINDOW_MS  | 60000   | Rate limit window in milliseconds       |
| TRUST_PROXY    | 0       | Ignore forwarded addresses by default.  |

Keep `TRUST_PROXY=0` for local and direct connections. The limiter uses the socket address even if a client supplies `X-Forwarded-For`. Set `TRUST_PROXY=1` only in the Vercel environment, where the trusted proxy supplies the client address. Rate limits are per process and do not span function instances.

## Dashboard

Open the service selector, choose any combination and apply the filter. [Search and ledger](http://localhost:3000/?service=search,ledger) is a shareable example. The browser fetches and validates the full snapshot once for calendar bounds. The calendar menu loads a selected date range from the API with inclusive `from` and `to` parameters. Its presets end on the snapshot date. Service selection recomputes weekly cards and ranking locally with the shared functions. The dashboard shows observed values without comparisons or stable labels for periods under 14 days.

Search by service name or region using the list search box. It updates `q` after 150 ms without fetching data. Search affects only the list. Quality covers all services in the date range and always includes the two held records. Invalid URL filters reset to the full view with a notice.

The charts share calendar dates and start at zero. Error rates share one scale across all services. Each service has its own latency scale. Pale bands mark weekends. A dot marks a day that worsened against the prior weekday in a triggered metric. Gaps indicate unknown values. The decision line describes traffic across the current selection. “Flat” means an absolute relative change below 0.5%. Onset is the start of the ongoing run of days when at least one triggered metric met its increase and ratio thresholds against the same weekday a week earlier. A day without qualifying evidence breaks the run.

For hot reload, run `npm run dev:web` in a second terminal alongside `npm start`. Vite proxies `/api` to the Express port. Use the same `PORT` in both terminals if overriding the default. IBM Plex Sans is bundled locally. The SPA fallback handles HTML navigation outside the API and health routes.

## HTTP

- [GET /healthz](http://localhost:3000/healthz) reports snapshot readiness.
- [GET /api/usage](http://localhost:3000/api/usage) defaults to all services and all 30 dates.
- [Filtered example](http://localhost:3000/api/usage?service=search,ledger&from=2026-10-24&to=2026-10-30) selects two services and seven dates. The service filter accepts a comma-separated list of exact roster names. Dates are inclusive ISO calendar days within the snapshot. Either bound can be omitted. Unknown keys, repeated parameters, invalid names, invalid dates and reversed ranges return 400.

Every response includes `X-Request-Id`. Errors use `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`.

Successful usage responses allow public caching for 300 seconds, support compression and return an ETag for conditional requests. Keep shared caches behind the company SSO boundary. Errors use `no-store`. Query validation names the failing fields without returning the supplied values.

### Reading a response

- `summary`, `days` and each ranked service's `summary` cover the full selection. Costs are integer cents, rates are percentages and latency is milliseconds. A null value means unavailable. Check coverage for partial totals.
- `cards` and ranking signals use up to the last seven selected dates ending at `to`. A comparison may look back outside the selection for the same service seven calendar days earlier. Each metric needs six valid pairs per service to report a change. Short windows keep observed values. Rate deltas are percentage points. Peak latency compares the winning service with itself.
- `issues` covers the selection and includes date-relevant ordering warnings. `roster` always includes all eight names. `heldIssues` always carries the unconfirmed identity and cost with complete raw source rows, even outside the filters. When rendering both issue lists, deduplicate by code and source indices.

See [the audit](ANALYSIS.md) for worked examples and [policy.ts](packages/shared/src/policy.ts) for the alert rule.

## Verify

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Use `npm run format` to apply Prettier.
