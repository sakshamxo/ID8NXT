import { expect, it } from 'vitest';
import { byPriority, classify, evaluate, policy, type Signal } from '../src/index.js';

const edge: Signal = { prior: 0.5, current: 0.75, pairs: 6, worseDays: 4 };
it('uses seven calendar days', () => expect(policy.weekDays).toBe(7));
it.each([
  ['errors', 0.5, 0.75, 'worse'],
  ['errors', 0.5, 0.74999, 'clear'],
  ['errors', 0, 0.25, 'worse'],
  ['errors', 0, 0.24999, 'clear'],
  ['errors', 1, 1.5, 'worse'],
  ['errors', 1, 1.49999, 'clear'],
  ['latency', 200, 300, 'worse'],
  ['latency', 200, 299.99, 'clear'],
  ['latency', 50, 150, 'worse'],
  ['latency', 50, 149.99, 'clear'],
  ['latency', 300, 450, 'worse'],
  ['latency', 300, 449.99, 'clear'],
] as const)('%s boundary %s to %s', (metric, prior, current, result) => {
  expect(evaluate({ ...edge, prior, current }, metric)).toBe(result);
});
it.each(['errors', 'latency'] as const)('enforces coverage and persistence for %s', (metric) => {
  const signal = { ...edge, current: 500 };
  expect(evaluate(signal, metric)).toBe('worse');
  expect(evaluate({ ...signal, pairs: 5 }, metric)).toBe('insufficient');
  expect(evaluate({ ...signal, worseDays: 3 }, metric)).toBe('clear');
  expect(evaluate({ ...signal, prior: null }, metric)).toBe('insufficient');
});
it('prioritizes both, either, missing and clear, then errors and name', () => {
  const both = { ...edge, current: 500 },
    missing = { ...edge, pairs: 5 },
    clear = { ...edge, current: 0 };
  const row = (service: string, errors: number, a: Signal, b: Signal) => ({
    service,
    week: { errors },
    ...classify(a, b),
  });
  const rows = [
    row('z', 99, clear, clear),
    row('y', 1, missing, clear),
    row('c', 1, edge, missing),
    row('b', 1, clear, both),
    row('a', 0, both, both),
    row('d', 2, edge, clear),
  ];
  expect(rows.sort(byPriority).map((r) => r.service)).toEqual(['a', 'd', 'b', 'c', 'y', 'z']);
});
