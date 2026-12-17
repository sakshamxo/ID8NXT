# Morning service review | October 2026

**Investigate search first.** On October 30, search recorded 9,911 errors in 276,439 requests (3.585%) and a daily p95 of 1,389 ms. It accounted for 76.9% of the day's errors. Start by checking changes and dependencies around October 21. The file cannot establish cause or current production health.

**Check the October 19 gateway export separately.** One disputed label creates a misleading traffic increase. It does not explain the search deterioration.

## 1. Source and audit

Source `data/service-usage.json`, SHA-256 `B819E48538D09905F4A7A8B7C9CAFAB2DA390AE0DC642480C698EC87220412C3`. All indices are **zero-based JSON array positions before sorting**. Dates below are in October 2026. Preserve date-only strings as calendar days without local time conversion.

There are 241 raw rows, 30 distinct dates from October 1 through 30 and nine literal service names. Eight names recur regularly. Each of these eight has a single observed region. The approved grid has 8 × 30 = 240 service-days. For this file, checking the region as part of the key yields the same collisions. The key is one canonical service per calendar day.

### Coverage by name

| Literal name | Region | Raw rows | Accepted days | Missing days | Valid p95 / cost days |
|---|---|---:|---:|---|---:|
| auth-api | ap-south-1 | 30 | 30 | None | 29 / 30 |
| payments-api | ap-south-1 | 31 | 30 | None | 30 / 30 |
| search | ap-southeast-1 | 30 | 30 | None | 30 / 29 |
| notifications | ap-south-1 | 30 | 30 | None | 30 / 30 |
| reports | eu-west-1 | 30 | 30 | None | 30 / 30 |
| media-resize | us-east-1 | 30 | 30 | None | 29 / 30 |
| web-gateway | ap-south-1 | 29 | 29 | 19 | 29 / 29 |
| ledger | ap-south-1 | 30 | 30 | None | 30 / 30 |
| Payments-API | ap-south-1 | 1 | 0 | Disputed identity on 19 | — |

The last spelling occurs only on the 19th. Treat it as an identity conflict, pending verification. The other 29 dates do not establish gaps for a ninth service.

### Raw evidence

| Index | Date | Service as supplied | Region | Requests | Errors | p95_ms | cost_usd |
|---|---|---|---|---:|---:|---:|---:|
| 37 | 10-05 | media-resize | us-east-1 | 56,975 | 584 | null | 76.88 |
| 66 | 10-09 | search | ap-southeast-1 | 273,809 | 1,695 | 248 | -130.28 |
| 89 | 10-12 | payments-api | ap-south-1 | 92,895 | 280 | 167 | 92.04 |
| 90 | 10-12 | payments-api | ap-south-1 | 92,895 | 280 | 167 | 92.04 |
| 113 | 10-15 | auth-api | ap-south-1 | 179,434 | 425 | null | 42.26 |
| 146 | 10-19 | payments-api | ap-south-1 | 95,398 | 445 | 183 | 96.98 |
| 151 | 10-19 | Payments-API | ap-south-1 | 588,035 | 737 | 46 | 147.03 |
| None | 10-19 | web-gateway | ap-south-1 | — | — | — | — |
| 200 | 10-26 | search | ap-southeast-1 | 243,577 | 5,558 | 1,019 | 127.79 |
| 201 | 10-26 | auth-api | ap-south-1 | 189,766 | 466 | 108 | 44.62 |
| 202 | 10-26 | payments-api | ap-south-1 | 94,312 | 306 | 182 | 96.29 |
| 203 | 10-25 | ledger | ap-south-1 | 43,261 | 109 | 141 | 39.57 |

### Handling and operational impact

Keep an audit record of the raw values, original indices, reason, action and affected metrics. The last column gives the proposed **always-visible** text or mark. Include these even when the affected date is outside the headline week.

| Source | Proposed treatment and reason | Effect on the morning decision | Main screen |
|---|---|---|---|
| 37 | Exclude only the unknown p95. Keep counts and spend. | No evidence of a fast day. Zero filling would move the Oct 1–7 median from 401 to 398 ms. | media-resize row, “Oct 5 p95 missing · 29/30”, broken latency line |
| 66 | Withhold the cost pending confirmation of credits. Preserve its sign in the audit. Keep traffic, errors and p95. | Search has $3,314.21 in known spend over 29 days. Counting the negative would give $3,183.93 and suggest savings. No basis for flipping the sign. | search row, “Oct 9 −$130.28 held · 29/30”, gap in spend |
| 89, 90 | Exact repeat across every field. Count 89 once and record 90 as suppressed. | Prevents a false doubling of payments on the 12th and an extra 92,895 requests, 280 errors and $92.04. | payments-api row, “Oct 12 duplicate ×1 removed” |
| 113 | Keep counts and spend, exclude only p95. | Oct 15–21 has six readings, median 102.5 ms. A zero would imply a sudden speedup on the 15th. | auth-api row, “Oct 15 p95 missing · 29/30”, broken latency line |
| 146, 151 | Use case folding to detect the collision. Keep the consistent canonical 146. Quarantine all of 151 pending a source correction. | Merging yields 683,433 payments requests and 0.173% errors instead of 95,398 and 0.466%. This invents a surge and dilutes the failure rate. | Shared notice, “Oct 19 Payments-API #151 held · likely gateway”, mark payments and gateway |
| Missing Oct 19 | Leave the gateway day unknown. Compare only paired dates. | No evidence of a gateway outage. Comparing seven days with six would show +20.98% traffic. Six matched pairs show +3.62%. | web-gateway row, “Oct 19 missing · 29/30 · 6/7 pairs”, broken lines |
| 200–203 | Sort a copy by calendar date and stable service order. The 26th starts at 200, then 203 returns to the 25th. These four rows are complete. | Prevents a backwards trend segment or a wrong day boundary when scanning the file. Date-keyed totals stay unchanged. | Quality strip, “Oct 25–26 reordered #200–203” |

**Why row 151 merits investigation.** It sits between media-resize and ledger in the usual gateway position. Its region is shared by both candidates. Other gateway records span 335,464–677,548 requests, 41–52 ms and $80.23–$165.87. Payments spans 49,101–98,614 requests, 162–204 ms and $47.84–$100.65. All three values fit gateway and fall outside payments. Row 146 fits payments. Position and ranges are evidence, insufficient for automatic relabeling. If the owner confirms gateway, its full-week traffic change becomes +2.40% and fleet traffic changes by −0.23%. Search is unaffected.

**Other checks.** All rows have the same seven fields. Dates are valid, all expected calendar dates occur, and there are no other name variants, surrounding spaces, region changes, duplicate keys, nulls, date reversals or missing service-days. Requests and errors are positive integers with errors ≤ requests. All observed p95 values are positive. The only negative is #66. The high search readings remain valid observations. Service order within a date has no metric meaning.

**Reconciliation.** 241 − 1 repeat − 1 held = 239/240 accepted service-days. Counts cover 239, p95 covers 237, cost covers 238. Observed totals are 44,229,319 requests, 167,518 errors (0.37875%) and $16,713.25 known spend. These are partial monthly observations. Show all three coverage counts in the quality strip.

## 2. Weekly rhythm and change over 30 days

On complete fleet dates, weekdays averaged **1,676,818 requests** (21 days) and weekends **995,871** (8 days), down **40.6%**. Daily spend averaged **$632.65** on 20 complete weekdays and **$381.38** on the eight weekend days, down **39.7%**. Omit Oct 19 for both calculations and Oct 9 for spend only. Saturday and Sunday averaged 1.001M and 0.991M requests respectively. Every service dips on weekends. A Monday rebound alone is weak evidence of an incident.

The table compares Oct 1–7 with Oct 24–30. Each includes every day of the week once. Weekend changes use each service's available weekend and weekday daily means across the full 30 days. Error rates use total errors divided by total requests. Latency is the **median of that service's observed daily p95 values** in each week. It describes a typical day's tail. The underlying request distribution is unavailable.

| Service | Weekend requests vs weekdays | Weekly requests | Error rate | Median daily p95, ms | Weekly spend |
|---|---:|---:|---:|---:|---:|
| search | −40.3% | 1,636,265 → 1,564,182 | 0.628% → 2.695% | 227 → 1,102 | $815.28 → $782.03 |
| reports | −37.3% | 73,818 → 74,303 | 0.967% → 0.907% | 980 → 993 | $336.47 → $336.22 |
| media-resize | −39.3% | 343,415 → 348,509 | 0.894% → 0.765% | 401 (6/7) → 451 | $467.95 → $488.18 |
| auth-api | −41.0% | 1,092,540 → 1,149,998 | 0.185% → 0.221% | 98 → 95 | $247.80 → $264.61 |
| payments-api | −40.5% | 571,713 → 558,591 | 0.400% → 0.408% | 172 → 184 | $567.83 → $549.15 |
| notifications | −41.0% | 2,451,138 → 2,401,143 | 0.309% → 0.305% | 65 → 61 | $215.61 → $211.82 |
| web-gateway | −40.8% | 3,709,752 → 3,920,917 | 0.095% → 0.105% | 44 → 47 | $903.24 → $951.54 |
| ledger | −38.1% | 426,455 → 436,484 | 0.197% → 0.208% | 158 → 148 | $380.43 → $391.16 |

**Search breaks its previous range.** Over Oct 1–20 the rate was 0.611% and daily p95 stayed between 221 and 272 ms. On Oct 21, both rose to 0.989% and 335 ms. Over Oct 21–30 the rate was 2.191%. On every day from the 26th through the 30th, p95 exceeded one second. The rate dipped on the 28th, so the rise was not uninterrupted.

| Search | Oct 1–7 | Oct 8–14 | Oct 15–21 | Oct 22–28 | Oct 29–30 only |
|---|---:|---:|---:|---:|---:|
| Errors / requests, % | 0.628 | 0.624 | 0.647 | 1.947 | 3.582 |
| Median daily p95, ms | 227 | 257 | 253 | 765 | 1,320.5 |

**Other signals.** Reports has high baseline latency. Its weekly medians were 980, 893, 850 and 993 ms over the four full blocks above. Media-resize rose from 401 to 451 ms between the opening and closing weeks, while its errors fell. Gateway and auth gained 5.7% and 5.3% traffic. No other service's first-to-last error rate rose by even 0.04 percentage points. These descriptions do not establish compliance with any service objective.

## 3. Morning cards and decision rule

### Calendar and coverage

Use the latest valid file date D, here Oct 30. Display this date prominently and label the snapshot as historical. The current window C is D−6 through D (Oct 24–30). P is D−13 through D−7 (Oct 17–23). Never backfill a missing date with an older observation.

Show **current observed values** with valid/expected counts. Display “partial” for incomplete coverage and “unavailable” for no observations. For each metric, form matching pairs (service, date in C) and (same service, date − 7 in P) only if both inputs are usable for that metric. Recompute **both** sides of the change on those pairs. Print the matched values and pair count if the comparison differs from the headline. No imputation or scaling. The approved minimum for a change is six pairs per included service, otherwise show “insufficient comparison” with coverage. A fleet change requires every service to meet the minimum. Keep current observations visible independently.

Here the 26th for gateway enters current totals but lacks a partner on the 19th. Fleet changes use 55/56 pairs. All seven other services have 7/7. This corrects the apparent +5.70% request increase and +5.24% spend increase from unequal coverage.

Let Δ% = 100 × (matched current − matched prior) / matched prior. With a zero prior, display the absolute difference and “zero baseline”. Use percentage points (pp) for differences between rates. Compute on unrounded values, round only for display.

| Card and decision | Exact calculation | Current value | Matched comparison, prior → current |
|---|---|---:|---|
| Requests · Did demand change? | Sum valid request counts. Change by Δ%. | 10,454,127 (56/56) | 9,890,466 → 9,891,400 · **+0.009%** |
| Error rate · How much traffic failed? | 100 × Σerrors / Σrequests on rows with both counts valid and positive requests. Also show Σerrors. Zero denominator means unavailable. Subtract prior rate in pp. | 0.599% · 62,655 errors (56/56) | 34,393 / 9,890,466 → 62,177 / 9,891,400 · 0.348% → 0.629% · **+0.281 pp** |
| Highest daily p95 · Where was the slowest tail observed? | Max valid daily p95 in C, with service and date. For that same service compare its two matched maxima in ms. Break ties by latest date then service name. Suppress the change if the winning day is unpaired. | search · Oct 30 · 1,389 ms (56/56) | search 598 → 1,389 ms · **+791 ms** (7/7) |
| Known spend · Should we investigate cost growth? | Sum valid integer cents, divide by 100 for USD. Change by Δ%. | $3,974.71 (56/56) | $3,776.71 → $3,834.26 · **+1.52%** |

No card estimates a fleet or weekly request-level percentile. The highest daily p95 is sensitive to one spike. Use the multi-day rule below to prioritize services.

### Approved worsening rule

For each service compare its two matched weeks. Evaluate errors and latency independently, each with at least six pairs. A signal must also have at least four paired days with a strictly higher current daily value for that metric.

* **Errors** trigger when the weighted rate rises by ≥0.25 pp and the current rate is ≥1.5 × prior. A zero prior still requires the absolute increase.
* **Latency** triggers when the median daily p95 rises by ≥100 ms and is ≥1.5 × prior. For even counts take the midpoint of the two central values.
* Either trigger means **worsening**. Show both reasons if both fire. If neither fires and either is unevaluable, show **insufficient data**. Otherwise show **no trigger**. Keep missing-data warnings alongside any positive signal. Rank both triggers first, then one, then insufficient, then no trigger. Within a group use current errors descending then service name.

**Result for this snapshot** — only search triggers. Its weighted rate rose from 13,495 / 1,605,568 (0.841%) to 42,156 / 1,564,182 (2.695%), **+1.855 pp** on **2.58% less traffic**. Median daily p95 went from 264 to 1,102 ms (**+838 ms, +317.4%**). Both worsened on 7/7 pairs. Search contributed 67.3% of the latest week's errors. On matched dates, the other seven services combined fell from 20,898 to 20,021 errors. Search alone accounts for more than the net increase.

## 4. Implementation plan

### First glance

1. **Decision line** — “Oct 30, 2026 · Historical snapshot · Investigate search · 0.841% → 2.695% errors · 264 → 1,102 ms median daily p95 · 7/7 days worse.” Include the two date ranges once.
2. **Four cards** — compact numbers with the matched comparisons above. A common coverage line explains exactly why the two fleet bases differ.
3. **All eight services** — one ranked list. Align service, reason, weekly requests, errors and rate, median daily p95, spend and quality notes. Pair the rate and latency with 30-day lines sharing a date axis, lightly mark weekends and leave gaps. Label units and values directly. Use tabular numerals and one strong accent plus a text label for worsening. Show dates and causes of quality issues in the affected rows and the shared strip.
4. **Quality strip** — counts for accepted days, latency and spend, the held label, unmatched gateway dates and the sort correction. No tabs, drill-downs, pagination, required clicks, hover-only facts or dismissible warnings. The service filter is required. Preserve the eight-name roster and both raw held records under every filter.

### Responsive behavior

| Available CSS width | Layout |
|---|---|
| 320 | Wrap the decision line. Use two pairs of compact cards if values fit, otherwise stack. Put an eight-name status index next, then eight single-column rows with labeled metric pairs and notes. |
| 480 | Two-by-two cards, two-column status index, one service per row with a second line for trends and quality. |
| 768 | Four fluid cards when content fits, otherwise two-by-two. Align eight full-width rows with service and status followed by two lines of numbers, trends and warnings. |
| 1024 | One row of four cards, compact eight-row semantic table, inline trends and wrapping notes. Aim to fit the overview in one desktop viewport. |
| 1440+ | Keep one table and four cards. Give spare space to aligned trend lines and quality notes. Limit prose measure and scale gutters on ultrawide displays. |

Use these widths as test cases. Keep components fluid with intrinsic grid tracks, fractional units, zero minimum inline size for shrinking children, scalable SVGs, relative text sizing and safe wrapping. Reflow by available space at 200% zoom. Preserve reading order, keyboard focus, contrast and text equivalents. Never clip data or use horizontal scrolling. At 1440×900 and 1280×800 the decision line, four cards and all eight services must fit without scrolling. Below 1024px wide, vertical scrolling is allowed.

### Architecture and delivery

* **npm workspaces** — one lockfile, strict TypeScript throughout. Build `packages/shared` first. It owns Zod schemas, inferred types and deterministic functions for cleaning, issue records, calendar pairing, summaries, service ranking and trend series. No filesystem, HTTP, clock, React or browser dependencies there.
* **apps/api** — Node and Express 5. Validate configuration with Zod, read the bundled JSON, validate individual fields, then clean and calculate once per loaded snapshot. Preserve valid fields when adjacent metrics fail. Serve `GET /api/usage` with dates, coverage, service summaries, cleaned daily observations and issue records. Serve `GET /healthz` with readiness and return 503 if the snapshot cannot be used. Avoid a database and background jobs.
* **HTTP boundary** — request ID and pino-http logging first, then helmet, rate limiting for API traffic and Zod validation middleware for route input. Return the ID in a response header and in the single JSON error envelope `{ error: { code, message, requestId } }` for invalid requests, unknown routes, unsupported methods, throttling and server errors. Log context and status without raw payloads or stack traces in responses.
* **apps/web** — Vite, React, strict TypeScript and Tailwind. TanStack Query owns the fetched snapshot. Validate responses with shared schemas and derive chart series with shared functions. Validate the required service filter with Zod in URL search parameters. Date controls and search are stretches. For invalid input, surface invalid values and restore the full view. Keep ephemeral UI state in `useState`. No global store or duplicated derived state. Show loading, empty, partial and failed states explicitly.
* **Run and deploy** — root `npm start` builds shared, web and API, then runs one Node listener serving the built Vite assets and API on the same origin. Keep API errors out of the SPA fallback. Export the Express app independently of `listen()`. A Vercel function can import that export, with the dataset included in the function bundle and static web output served separately. No Docker or separate production frontend process.
* **Tests** — Vitest for every anomaly above, identity conflicts, input immutability, missing pairs, weekday boundaries, weighted rates, money, nulls, zero baselines, even medians, coverage thresholds and ranking. Use supertest against the exported app for success, health, validation, request IDs, security headers, rate limits and error shape. One React Testing Library test renders the snapshot and finds search, both reasons, four cards, all eight names and each quality warning without interaction.
* **Checks** — ESLint, Prettier and GitHub Actions with `npm ci`, lint including formatting, typecheck, test and build. Smoke-test `npm start`, the API, health and a browser reload. Check all five widths at 100% and 200% zoom for overflow, clipping, readability and first-viewport fit at the agreed height.

### Decisions

The file is historical. Use date-only days without refresh or freshness checks. Keep #151 quarantined and #66 withheld, always showing both raw records. The weekday comparison and worsening rule are approved. Use company SSO upstream in production with no application authentication. See [README.md](README.md) for the API filter and window contract.
