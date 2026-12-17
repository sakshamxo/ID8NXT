import { it, expect } from 'vitest';
import { cleanSnapshot, createUsageQuerySchema, usage } from '@id8nxt/shared';
import records from '../../../data/service-usage.json' with { type: 'json' };
import { toServiceView } from '../src/lib/viewModel.js';
import { count, rate, ms, dollars, deltaPP, deltaMs } from '../src/lib/format.js';
const source = cleanSnapshot(records);
const view = usage(source, createUsageQuerySchema(source.bounds).parse({}));
it('maps one ranked service to the common table and card presentation', () => {
  const row = toServiceView(view.ranking[0]!, view);
  expect(row).toMatchObject({
    service: 'search',
    status: 'worsening',
    requests: '1,564,182',
    errors: '2.695%',
    latency: '1,102\u00a0ms',
    spend: '$782.03',
    errorChange: '+1.855 pp',
    latencyChange: '+838 ms',
    notes: 'Cost withheld · Oct 9',
  });
  expect(row.errorTrend.points.filter((p) => p.flag)).toHaveLength(7);
  expect(row.latencyTrend.points).toHaveLength(30);
});
it('formats counts, rates, times, currency and signed changes centrally', () => {
  expect(count(1564182)).toBe('1,564,182');
  expect(rate(2.69508)).toBe('2.695%');
  expect(ms(1234)).toBe('1,234\u00a0ms');
  expect(dollars(10000)).toBe('$100.00');
  expect(deltaPP(-0.25)).toBe('−0.250 pp');
  expect(deltaMs(100)).toBe('+100 ms');
});
