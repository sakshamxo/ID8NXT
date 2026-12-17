import { crossesThreshold, policy, type Metric } from './policy.js';
import { calendar, shift, type Bounds, type Day, type Service } from './schema.js';

const rateEligible = (r: Day) => r.requests !== null && r.requests > 0 && r.errors !== null;
function rate(rows: Day[]) {
  if (!rows.length) return null;
  const counts = rows.reduce(
    (a, r) => ({ errors: a.errors + r.errors!, requests: a.requests + r.requests! }),
    { errors: 0, requests: 0 },
  );
  return (counts.errors * 100) / counts.requests;
}
function total(rows: Day[], key: 'requests' | 'errors' | 'costCents') {
  return rows.length ? rows.reduce((n, r) => n + r[key]!, 0) : null;
}
function median(rows: Day[]) {
  const values = rows.map((r) => r.p95_ms!).sort((a, b) => a - b);
  if (!values.length) return null;
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid]! : (values[mid - 1]! + values[mid]!) / 2;
}
export function summarize(rows: Day[], expected: number) {
  const requests = rows.filter((r) => r.requests !== null);
  const valid = rows.filter(rateEligible);
  const costs = rows.filter((r) => r.costCents !== null);
  const latency = rows.filter((r) => r.p95_ms !== null);
  const top = latency.sort(
    (a, b) =>
      b.p95_ms! - a.p95_ms! || b.date.localeCompare(a.date) || a.service.localeCompare(b.service),
  )[0];
  return {
    requests: total(requests, 'requests'),
    errors: total(valid, 'errors'),
    rateRequests: total(valid, 'requests'),
    errorRatePct: rate(valid),
    costCents: total(costs, 'costCents'),
    peak: top ? { service: top.service, date: top.date, p95_ms: top.p95_ms! } : null,
    coverage: {
      expected,
      days: rows.length,
      requests: requests.length,
      errorRate: valid.length,
      cost: costs.length,
      latency: latency.length,
    },
  };
}
export function serviceSummary(rows: Day[], expected: number) {
  return {
    ...summarize(rows, expected),
    medianDailyP95: median(rows.filter((r) => r.p95_ms !== null)),
  };
}

type Pair = { current: Day; prior: Day };
export function weekdayPairs(current: Day[], history: Day[]): Pair[] {
  const lookup = new Map(history.map((r) => [r.service + r.date, r]));
  return current.flatMap((row) => {
    const prior = lookup.get(row.service + shift(row.date, -policy.weekDays));
    return prior ? [{ current: row, prior }] : [];
  });
}

export function dailyErrorRate(day: Day | undefined) {
  return day && rateEligible(day) ? rate([day]) : null;
}

// A flagged dot is a worse matched weekday contributing to a triggered weekly signal.
export function trendSeries(
  days: Day[],
  range: Bounds,
  weekStart: string,
  service: Service,
  flags: readonly ('errors' | 'latency')[],
) {
  const history = days.filter((d) => d.service === service);
  const byDate = new Map(history.map((d) => [d.date, d]));
  return calendar(range.from, range.to).map((date) => {
    const day = byDate.get(date);
    const prior = date >= weekStart ? byDate.get(shift(date, -policy.weekDays)) : undefined;
    const errors = dailyErrorRate(day),
      previous = dailyErrorRate(prior);
    const latency = day?.p95_ms ?? null;
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
    return {
      date,
      weekend: weekday === 0 || weekday === 6,
      errors: {
        value: errors,
        flag: flags.includes('errors') && errors !== null && previous !== null && errors > previous,
      },
      latency: {
        value: latency,
        flag:
          flags.includes('latency') &&
          latency !== null &&
          prior?.p95_ms != null &&
          latency > prior.p95_ms,
      },
    };
  });
}

// Walk the complete calendar backwards. A missing pair cannot extend the current run.
export function worseningOnset(
  series: ReturnType<typeof trendSeries>,
  triggers: readonly Metric[],
) {
  let onset: string | null = null;
  for (let i = series.length - 1; i >= policy.weekDays; i--) {
    const day = series[i]!,
      prior = series[i - policy.weekDays]!;
    const worse = triggers.some((metric) => {
      const now = day[metric].value,
        before = prior[metric].value;
      return now !== null && before !== null && crossesThreshold(metric, before, now);
    });
    if (!worse) break;
    onset = day.date;
  }
  return onset;
}

function pairStats(
  pairs: Pair[],
  valid: (row: Day) => boolean,
  aggregate: (rows: Day[]) => number | null,
  services: Service[],
) {
  const usable = pairs.filter((p) => valid(p.current) && valid(p.prior));
  const current = usable.map((p) => p.current);
  const prior = usable.map((p) => p.prior);
  const enough = services.every(
    (s) => current.filter((r) => r.service === s).length >= policy.minPairs,
  );
  const now = aggregate(current),
    before = aggregate(prior);
  const delta = enough && now !== null && before !== null ? now - before : null;
  return {
    prior: before,
    current: now,
    pairs: usable.length,
    delta,
    changePct: delta !== null && before !== null && before !== 0 ? (100 * delta) / before : null,
  };
}

export function comparisons(pairs: Pair[], services: Service[]) {
  const stats = (valid: (r: Day) => boolean, aggregate: (rows: Day[]) => number | null) =>
    pairStats(pairs, valid, aggregate, services);
  return {
    requests: stats(
      (r) => r.requests !== null,
      (rows) => total(rows, 'requests'),
    ),
    costCents: stats(
      (r) => r.costCents !== null,
      (rows) => total(rows, 'costCents'),
    ),
    errorRatePct: stats(rateEligible, rate),
    errors: stats(rateEligible, (rows) => total(rows, 'errors')),
    rateRequests: stats(rateEligible, (rows) => total(rows, 'requests')),
  };
}
export function signals(pairs: Pair[], service: Service) {
  const errors = pairStats(pairs, rateEligible, rate, [service]);
  const valid = (r: Day) => r.p95_ms !== null;
  const latency = pairStats(pairs, valid, median, [service]);
  return {
    errors: {
      ...errors,
      worseDays: pairs.filter(
        ({ current: c, prior: p }) =>
          rateEligible(c) && rateEligible(p) && c.errors! * p.requests! > p.errors! * c.requests!,
      ).length,
    },
    latency: {
      ...latency,
      worseDays: pairs.filter(
        ({ current: c, prior: p }) => valid(c) && valid(p) && c.p95_ms! > p.p95_ms!,
      ).length,
    },
  };
}

export function peakComparison(pairs: Pair[], peak: ReturnType<typeof summarize>['peak']) {
  if (!peak) return null;
  const servicePairs = pairs.filter((p) => p.current.service === peak.service);
  const stats = pairStats(
    servicePairs,
    (r) => r.p95_ms !== null,
    (rows) => (rows.length ? Math.max(...rows.map((r) => r.p95_ms!)) : null),
    [peak.service],
  );
  const paired = servicePairs.some((p) => p.current.date === peak.date && p.prior.p95_ms !== null);
  return {
    service: peak.service,
    paired,
    ...stats,
    ...(paired ? {} : { delta: null, changePct: null }),
  };
}
