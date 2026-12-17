import { it, expect } from 'vitest';
import { cleanSnapshot, createUsageQuerySchema, usage } from '@id8nxt/shared';
import records from '../../../data/service-usage.json' with { type: 'json' };
import { toServiceView } from '../src/lib/viewModel.js';
import { errorCeiling, sparkY } from '../src/lib/scale.js';
import { changePct, count, rate, ms, dollars, deltaPP, deltaMs } from '../src/lib/format.js';
const source = cleanSnapshot(records);
const view = usage(source, createUsageQuerySchema(source.bounds).parse({}));
it('maps one ranked service to the common table and card presentation', () => {
  const row = toServiceView(view.ranking[0]!, view, errorCeiling(view.days));
  expect(row).toMatchObject({
    service: 'search',
    status: 'worsening',
    requests: '1.56M',
    errors: '2.70%',
    latency: '1,102\u00a0ms',
    spend: '$782.03',
    errorChange: '+1.85 pp',
    latencyChange: '+838 ms',
    notes: 'Cost withheld · Oct 9',
  });
  expect(row.errorTrend.points.filter((p) => p.flag)).toHaveLength(7);
  expect(row.latencyTrend.points).toHaveLength(30);
});
it('formats counts, rates, times, currency and signed changes centrally', () => {
  expect(count(1564182)).toBe('1.56M');
  expect(rate(2.69508)).toBe('2.70%');
  expect(ms(1234)).toBe('1,234\u00a0ms');
  expect(dollars(10000)).toBe('$100.00');
  expect(deltaPP(-0.25)).toBe('−0.25 pp');
  expect(deltaMs(100)).toBe('+100 ms');
});

it('distinguishes flat traffic from changes at the half percent boundary', () => {
  expect(count(10454127)).toBe('10.5M');
  expect(rate(0.59933)).toBe('0.60%');
  expect(changePct(-0.4999)).toBe('flat');
  expect(changePct(0.4999)).toBe('flat');
  expect(changePct(0.5)).toBe('+0.5%');
  expect(changePct(-0.5)).toBe('−0.5%');
  expect(ms(44.5)).toBe('45\u00a0ms');
  expect(deltaPP(-0.0001)).toBe('0.00 pp');
  expect(dollars(-13028)).toBe('−$130.28');
});
it('scales errors together and latency per service from zero', () => {
  const max = errorCeiling(view.days);
  const rows = view.ranking.map((row) => toServiceView(row, view, max));
  expect(max).toBeCloseTo(3.58524, 4);
  for (const row of rows) {
    expect(row.errorTrend.max).toBe(max);
    expect(row.latencyTrend.max).toBe(
      Math.max(...row.latencyTrend.points.map((p) => p.value ?? 0)),
    );
  }
  expect(sparkY(0, 0, 32)).toBe(27);
  expect(sparkY(0, max, 40)).toBe(35);
  expect(sparkY(max, max, 40)).toBe(5);
});
