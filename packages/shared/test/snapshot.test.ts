import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cleanSnapshot,
  trendSeries,
  worseningOnset,
  usage,
  createUsageQuerySchema,
  usageResponseSchema,
  shift,
  summarize,
  weekdayPairs,
  peakComparison,
  serviceSummary,
  comparisons,
  type Day,
} from '../src/index.js';

const raw = JSON.parse(
  readFileSync(new URL('../../../data/service-usage.json', import.meta.url), 'utf8'),
) as Record<string, unknown>[];
const before = structuredClone(raw);
const snapshot = cleanSnapshot(raw);
const usageQuerySchema = createUsageQuerySchema(snapshot.bounds);
const view = usage(snapshot, usageQuerySchema.parse({}));
const { days, issues, ranking, cards } = view;

it('dates the current sustained deterioration using only triggered metrics and paired weekdays', () => {
  const series = trendSeries(days, snapshot.bounds, cards.from, 'search', ['errors', 'latency']);
  expect(worseningOnset(series, ['errors', 'latency'])).toBe('2026-10-21');
  expect(worseningOnset(series, [])).toBeNull();
  expect(worseningOnset(series.slice(0, 7), ['errors'])).toBeNull();
  const gap = trendSeries(
    days.filter((d) => d.date !== '2026-10-27'),
    snapshot.bounds,
    cards.from,
    'search',
    ['errors'],
  );
  expect(worseningOnset(gap, ['errors'])).toBe('2026-10-28');
  expect(worseningOnset(gap.slice(0, 27), ['errors'])).toBeNull();
});

it('derives November bounds from a shifted canonical fixture, including gaps', () => {
  const shifted = raw
    .slice(0, 16)
    .map((row, i) => ({ ...row, date: i < 8 ? '2026-11-03' : '2026-11-01' }));
  const result = cleanSnapshot(shifted);
  expect(result.bounds).toEqual({ from: '2026-11-01', to: '2026-11-03' });
  expect(result.days).toHaveLength(16);
  expect(result.issues.filter((i) => i.code === 'identity')).toEqual([]);
  expect(result.issues.filter((i) => i.code === 'missing-day')).toHaveLength(8);
  const query = createUsageQuerySchema(result.bounds);
  expect(usage(result, query.parse({})).snapshot).toEqual(result.bounds);
  expect(query.safeParse({ from: '2026-10-30' }).success).toBe(false);
});

it('distinguishes identity causes and retains their raw values', () => {
  const variants = [
    { ...raw[0], service: ' auth-api ' },
    { ...raw[0], service: ' AUTH-api ' },
    { ...raw[0], region: 'eu-west-1' },
    { ...raw[0], service: 'unlisted' },
  ];
  const result = cleanSnapshot(variants);
  const held = result.issues.filter((i) => i.code === 'identity');
  expect(held.map((i) => i.reason)).toEqual([
    'whitespace variant of auth-api',
    'case and whitespace variant of auth-api',
    'region mismatch for auth-api (expected ap-south-1)',
    'unknown service',
  ]);
  expect(held.map((i) => i.sources[0]?.raw)).toEqual(variants);
  expect(result.days).toHaveLength(0);
});

it('uses confirmed data for collision evidence regardless of source order', () => {
  const candidate = { ...raw[0], service: ' Ledger ' };
  const result = cleanSnapshot([candidate, raw[7], raw[0]]);
  expect(result.issues.find((i) => i.code === 'identity')?.reason).toBe(
    'case and whitespace variant of ledger, collides with #1; values fit auth-api ranges',
  );
  expect(result.days.map((d) => d.index)).toEqual([2, 1]);
  const outside = cleanSnapshot([{ ...candidate, p95_ms: 99999 }, raw[7], raw[0]]);
  expect(outside.issues.find((i) => i.code === 'identity')?.reason).not.toContain('values fit');
});

describe('October snapshot', () => {
  it('preserves source positions, input and the seven audit findings', () => {
    expect(raw).toEqual(before);
    expect(raw).toHaveLength(241);
    expect(days).toHaveLength(239);
    expect(issues).toHaveLength(7);
    expect(view.roster).toHaveLength(8);
    expect(usageResponseSchema.parse(view)).toEqual(view);
    expect(new Set(days.map((d) => d.service + d.date)).size).toBe(239);
    for (const service of view.roster)
      expect(days.filter((d) => d.service === service)).toHaveLength(
        service === 'web-gateway' ? 29 : 30,
      );
  });
  it.each([37, 113])('withholds only the missing latency at #%i', (index) => {
    expect(days.find((d) => d.index === index)).toMatchObject({
      p95_ms: null,
      requests: raw[index]!.requests,
      errors: raw[index]!.errors,
      costCents: Math.round(Number(raw[index]!.cost_usd) * 100),
    });
    expect(issues.find((i) => i.sources[0]?.index === index)).toMatchObject({
      code: 'invalid-p95',
      fields: ['p95_ms'],
    });
  });
  it('keeps #66 signed in the audit and out of known spend', () => {
    expect(view.heldIssues.find((i) => i.code === 'invalid-cost')?.sources).toEqual([
      { index: 66, raw: raw[66] },
    ]);
    expect(days.find((d) => d.index === 66)).toMatchObject({
      costCents: null,
      requests: 273809,
      errors: 1695,
      p95_ms: 248,
    });
    expect(ranking[0]?.summary.costCents).toBe(331421);
  });
  it('counts the exact repeat once', () => {
    expect(issues.find((i) => i.code === 'duplicate')?.sources.map((s) => s.index)).toEqual([
      89, 90,
    ]);
    expect(days.filter((d) => d.index === 89 || d.index === 90).map((d) => d.index)).toEqual([89]);
    expect(ranking.find((s) => s.service === 'payments-api')?.summary).toMatchObject({
      requests: 2450938,
      errors: 10091,
      costCents: 242794,
    });
  });
  it('quarantines #151, retains #146 and leaves a single gateway gap', () => {
    expect(view.heldIssues.find((i) => i.code === 'identity')?.reason).toBe(
      'case variant of payments-api, collides with #146; values fit web-gateway ranges',
    );
    expect(view.heldIssues.find((i) => i.code === 'identity')?.sources).toEqual([
      { index: 151, raw: raw[151] },
    ]);
    expect(days.some((d) => d.index === 151)).toBe(false);
    expect(days.find((d) => d.index === 146)).toMatchObject({
      service: 'payments-api',
      requests: 95398,
    });
    expect(issues.find((i) => i.code === 'missing-day')).toMatchObject({
      service: 'web-gateway',
      dates: ['2026-10-19'],
      sources: [],
    });
    expect(ranking.find((r) => r.service === 'web-gateway')?.comparison.latency).toMatchObject({
      pairs: 6,
      current: 44.5,
      prior: 44.5,
    });
  });
  it('orders the displaced block by calendar day without losing valid readings', () => {
    expect(issues.find((i) => i.code === 'out-of-order')?.sources.map((r) => r.index)).toEqual([
      200, 201, 202, 203,
    ]);
    expect(days.map((r) => r.date)).toEqual(days.map((r) => r.date).sort());
    expect(days.filter((d) => d.index >= 200 && d.index <= 203).map((d) => d.index)).toEqual([
      203, 201, 202, 200,
    ]);
  });
  it('reconciles all observed totals separately from matched deltas', () => {
    expect(view.summary).toMatchObject({
      requests: 44229319,
      errors: 167518,
      costCents: 1671325,
      coverage: { expected: 240, days: 239, cost: 238, latency: 237 },
    });
    expect(cards.observed).toMatchObject({
      requests: 10454127,
      errors: 62655,
      costCents: 397471,
      peak: { service: 'search', date: '2026-10-30', p95_ms: 1389 },
    });
    expect(cards.observed.errorRatePct).toBeCloseTo(0.599333, 6);
    expect(cards.matched).toMatchObject({
      requests: { pairs: 55, current: 9891400, prior: 9890466, delta: 934 },
      costCents: { pairs: 55, current: 383426, prior: 377671 },
      errors: { pairs: 55, current: 62177, prior: 34393 },
      peak: { service: 'search', pairs: 7, prior: 598, current: 1389, delta: 791 },
    });
    expect(cards.matched.errorRatePct.delta).toBeCloseTo(0.280857635, 8);
    expect(cards.matched.requests.changePct).toBeCloseTo(0.00944, 5);
    expect(cards.matched.costCents.changePct).toBeCloseTo(1.524, 3);
  });
  it('flags only search on both signals for all seven weekdays', () => {
    expect(ranking.filter((r) => r.status === 'worsening').map((r) => r.service)).toEqual([
      'search',
    ]);
    expect(ranking[0]).toMatchObject({
      reasons: ['errors', 'latency'],
      week: { errors: 42156, requests: 1564182 },
      comparison: {
        errors: { worseDays: 7, pairs: 7 },
        latency: { prior: 264, current: 1102, delta: 838, worseDays: 7 },
      },
    });
    expect(ranking[0]?.comparison.errors.delta).toBeCloseTo(1.85457, 5);
  });
  it('recomputes the selected window and short periods without inventing history', () => {
    const single = usage(
      snapshot,
      usageQuerySchema.parse({ service: 'search', from: '2026-10-30', to: '2026-10-30' }),
    );
    expect(single.summary).toMatchObject({ requests: 276439, errors: 9911, costCents: 13204 });
    expect(single.ranking[0]?.status).toBe('insufficient');
    expect(single.cards.matched.requests).toMatchObject({ pairs: 1, delta: null, changePct: null });
    const early = usage(
      snapshot,
      usageQuerySchema.parse({ to: '2026-10-07', service: 'media-resize' }),
    );
    expect(early.summary.coverage.latency).toBe(6);
    expect(early.ranking[0]?.week.medianDailyP95).toBe(401);
    expect(early.cards.matched.requests.pairs).toBe(0);
  });
});

describe('metric and cleaning edge cases', () => {
  const sample: Day = {
    ...days[0]!,
    date: '2026-10-10',
    service: 'search',
    region: 'ap-southeast-1',
  };
  it('withholds impossible counts, malformed costs and nonpositive latency', () => {
    const bad = cleanSnapshot([
      { ...raw[0], requests: -1, errors: -2, p95_ms: 0, cost_usd: 0.333 },
      { ...raw[1], requests: 2, errors: 3 },
    ]);
    expect(bad.days[0]).toMatchObject({
      requests: null,
      errors: null,
      p95_ms: null,
      costCents: null,
    });
    expect(bad.days[1]).toMatchObject({ requests: 2, errors: null });
  });
  it('quarantines ambiguous keys and missing identities without relying on indices', () => {
    const bad = cleanSnapshot([
      raw[1],
      { ...raw[1], requests: 10 },
      null,
      { ...raw[0], service: ' AUTH-API ' },
    ]);
    expect(bad.days).toHaveLength(0);
    expect(bad.issues.filter((i) => i.action === 'quarantined').map((i) => i.code)).toEqual([
      'identity',
      'identity',
      'conflict',
    ]);
  });
  it('keeps zero distinct from missing, weights rates, and chooses latest tied peak', () => {
    expect(summarize([], 1)).toMatchObject({
      errorRatePct: null,
      costCents: null,
      requests: null,
      peak: null,
    });
    expect(summarize([{ ...sample, requests: 0, errors: 0, costCents: 0 }], 1)).toMatchObject({
      requests: 0,
      errorRatePct: null,
      costCents: 0,
    });
    const rows = [
      { ...sample, requests: 1, errors: 1 },
      { ...sample, date: '2026-10-11', requests: 99, errors: 0 },
    ];
    expect(serviceSummary(rows, 2)).toMatchObject({
      errorRatePct: 1,
      peak: { date: '2026-10-11' },
    });
  });
  it('pairs by service and calendar date and suppresses unmatched peaks', () => {
    expect(shift('2026-01-03', -7)).toBe('2025-12-27');
    expect(
      weekdayPairs(
        [sample],
        [
          { ...sample, date: '2026-10-02' },
          { ...sample, date: '2026-10-03', service: 'ledger' },
        ],
      ),
    ).toEqual([]);
    const pairs = Array.from({ length: 6 }, (_, i) => ({
      current: { ...sample, date: shift(sample.date, i) },
      prior: { ...sample, costCents: 0 },
    }));
    expect(comparisons(pairs, ['search']).costCents).toMatchObject({
      prior: 0,
      delta: sample.costCents! * 6,
      changePct: null,
    });
    expect(comparisons(pairs, ['search', 'ledger']).requests.delta).toBeNull();
    expect(
      peakComparison(pairs, { service: 'search', date: '2026-10-16', p95_ms: 1000 }),
    ).toMatchObject({ paired: false, delta: null });
  });
});
