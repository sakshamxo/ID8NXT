# Working agreements

## Scope

Build a small internal morning review for an operations lead with ten minutes. Lead with which service needs attention and the numerical reason. Keep four headline cards, all eight services and data-quality warnings available together without interaction. See [ANALYSIS.md](ANALYSIS.md) for the source audit, worked examples, approved thresholds and product decisions. The current phase stops after shared, API and CI.

## Project boundaries

- Use npm workspaces, one root lockfile and strict TypeScript. Keep dependencies and abstractions proportional to this tool. No Docker, database or global client store.
- `packages/shared` owns Zod contracts, inferred types and pure cleaning, calendar, metric, trend and ranking functions. Both apps import this package. Keep I/O, current time and framework code outside it. Never duplicate formulas in React or Express.
- `apps/api` owns file access, validated configuration, snapshot preparation and read-only HTTP endpoints. Use Node and Express 5. Export the app separately from the listening entry point for supertest and a Vercel function.
- In the future web phase, the service filter is required. Date range controls and search are stretches. `apps/web` uses Vite, React and Tailwind. Use TanStack Query for server state, Zod-validated URL search parameters for filters and `useState` for transient UI state. Derive views from the validated response.

## Data integrity

- Treat `data/service-usage.json` as immutable input. Attach zero-based source indices before transforming anything. Keep raw values, reasons, actions and affected metrics in structured issue records. Index numbers in the audit are examples, never production correction rules.
- Validate dates, identities, regions and each metric. Preserve usable fields. Keep unknowns distinct from zero. Use calendar dates without local timezone shifts, a complete expected date grid and a sorted copy. Show gaps in lines and coverage.
- Detect case and whitespace collisions before merging. Count exact repeats once. Preserve unambiguous canonical records and quarantine disputed identities. Never assign a service from row order or metric resemblance alone. Surface unresolved conflicts and any approved correction.
- For the reviewed snapshot, withhold negative spend pending credit policy, leave missing latency unknown and retain plausible extreme readings. Use integer cents. Do not take absolute values, interpolate or discard whole days because one field failed.
- Anchor the latest seven calendar days to the snapshot date. Compare to the previous seven using same-service, same-weekday pairs valid for each metric. Label observed totals, matched comparisons, coverage and insufficient evidence separately. Use unrounded values for decisions.
- Compute error rates from sums on a common denominator population. Display rate changes in percentage points. Handle zero baselines explicitly. Never average p95 across services or claim a pooled percentile. Label a peak daily p95 and a per-service median of daily p95s distinctly.
- Keep approved minimum coverage, worsening thresholds and tie-breaking in `packages/shared/src/policy.ts` with boundary tests. Show the actual triggers and numbers. Insufficient evidence must never read as healthy.

## Interface and operations

- Follow the decision line, four cards, ranked services and visible quality notes in the plan. Keep the snapshot date conspicuous. Preserve warnings even outside the comparison window. No critical information behind tabs, clicks, hover, color alone or hidden overflow.
- Use semantic structure, keyboard access, visible focus, readable contrast, text equivalents for charts and fluid layouts. Check 320, 480, 768, 1024 and 1440+ CSS pixels through ultrawide at normal and 200% zoom. Verify no horizontal overflow or clipping. At 1440×900 and 1280×800 show the decision line, four cards and all eight services without scrolling. Below 1024px vertical scrolling is acceptable.
- Use Zod for config, route middleware and shared response schemas. The date-only snapshot is historical. No automatic refresh, freshness check or in-app auth. Production would use company SSO. Serve `GET /api/usage` and `GET /healthz`. Use pino-http with request IDs, helmet and API rate limiting. Return a request ID header and one error shape `{ error: { code, message, requestId } }`. Keep sensitive details out of logs and responses.
- Root `npm start` builds shared and API now. Once the web phase exists it must serve web plus API from one Node process. Keep static fallback separate from API and health routes. Account for the JSON file in deployment packaging. Do not deploy without authorization.

## Verification once implemented

- Add Vitest cases for each observed anomaly and its effect on metrics, weekday pairing, partial windows, malformed fields, zero denominators and exact flag boundaries. Keep fixture-specific expectations in tests only.
- Exercise the exported app with supertest. Include one user-facing UI test proving that the priority, reasons, cards, all eight services and quality notices appear without interaction.
- Use ESLint and Prettier. GitHub Actions must run `npm ci`, `npm run lint` (including formatting checks), `npm run typecheck`, `npm test` and `npm run build`. Smoke-test `npm start` and check responsive behavior before claiming readiness.
- Report actual checks run, failures and any remaining assumptions. Keep the audit and tests aligned when the data contract or approved policy changes.
