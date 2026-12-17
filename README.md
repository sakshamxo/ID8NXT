# Service health

## Run it

```sh
npm install && npm start
```

Run from the repository root with Node.js 22.14 or later. Open [localhost:3000](http://localhost:3000). Run `npm test` in another terminal.

## What the page tells you

In the October 2026 snapshot, **search needs attention** and the other seven services are stable.
Search has worsened since Oct 21, with its error rate rising from **0.84% to 2.70%** and median daily p95 from **264 to 1,102 ms** between Oct 17–23 and Oct 24–30.
Both metrics worsened on all seven matched days even as search requests fell **2.6%**, though weekly totals can hide short load spikes.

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

**Error rate** is Σerrors / Σrequests, expressed as a percentage, using rows with both counts and positive requests. **Median daily p95** is the median of one service’s daily p95 readings. The peak card shows the highest single reading. I never average p95 across services.

Cards show observed values for the last seven selected days, or fewer for shorter ranges. Coverage labels identify which week has missing data. Changes compare valid readings for the same service and weekday one week apart because weekend traffic drops about 41%. Ranges under 14 days show no weekly comparison.

The worsening rule in [policy.ts](packages/shared/src/policy.ts) requires six or more valid pairs, at least four worse days and a weekly increase of at least 50% for the same metric. The increase must also reach 0.25 percentage points for error rate or 100 ms for median daily p95. Either metric can trigger the flag.

## Architecture

- `packages/shared` contains Zod schemas, cleaning, metrics and ranking.
- `apps/api` uses Express 5 to clean the snapshot once at startup and serve `GET /api/usage`, `/healthz` and the built site.
- `apps/web` uses Vite, React, strict TypeScript and Tailwind CSS.
- TanStack Query caches API responses. URL parameters hold services, dates and search. Search filters only the list. React holds temporary UI state.
- Vitest, Supertest and Testing Library cover calculations, API and UI. GitHub Actions runs lint, typecheck, tests and build.

## Security and ops

Zod validates configuration, filters and API responses. Errors use `{ error: { code, message, requestId } }`. Pino logs request IDs. Helmet sets security headers. The API allows 120 requests per IP per minute per process by default.

Keep `TRUST_PROXY=0` for direct connections so forged forwarding headers cannot bypass the limit. Set `TRUST_PROXY=1` only on Vercel. There’s no built-in login. Use company SSO in production.

## Where I stopped and what I'd change next

- This is a historical snapshot. I’d check deployments and dependencies around Oct 21 to investigate the cause.
- I’d confirm rows 66 and 151 with the source owners before changing totals.
- I’d shorten chart labels and test the daily descriptions with a screen reader.

## How I used Codex

I built this with Codex (GPT-6.3 Astra) in small steps and reviewed each one before moving on.

- **Plan first.** I asked Codex to go through the data and suggest a plan without writing code. It found the data issues and suggested comparing each day with the same weekday the week before, which handles the missing gateway day better than my first idea, so I kept it. I pushed back where the plan drifted from the brief: it had made the service filter optional and the API had no filter parameters.
- **Review each phase.** I ran the checks myself after every step and caught things it missed: dates hard-coded to October, a generic explanation for the mislabelled row, a rate limiter that could be bypassed with a fake proxy header (I tested it with 125 requests against a limit of 120), chart dots that stretched on wider screens, and labels that read like rule internals ("No trigger" became "Stable"). Each fix went in as its own commit with a test.
- **After the Codex limit.** When I ran out of Codex credits, I fixed the desktop layout myself and used ChatGPT for the small Vercel config (`vercel.json` and `api/index.js`).
