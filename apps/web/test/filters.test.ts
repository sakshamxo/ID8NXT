import { expect, it } from 'vitest';
import { roster } from '@id8nxt/shared';
import { parseFilters } from '../src/hooks/useServiceFilter.js';
import { hasTwoWeeks } from '../src/lib/viewModel.js';

const bounds = { from: '2026-11-01', to: '2026-11-30' };
it('uses inclusive bounds from the loaded snapshot and decodes the list search separately', () => {
  expect(parseFilters('', bounds)).toEqual({ ...bounds, services: roster, q: '' });
  expect(parseFilters('?service=ledger,search&from=2026-11-12&q=+US-east-1+', bounds)).toEqual({
    from: '2026-11-12',
    to: bounds.to,
    services: ['search', 'ledger'],
    q: 'US-east-1',
  });
  expect(parseFilters('?to=2026-11-01&q=a%26b', bounds)).toEqual({
    from: bounds.from,
    to: bounds.from,
    services: roster,
    q: 'a&b',
  });
});
it.each([
  '?q=a&q=b',
  '?from=2026-11-04&from=2026-11-05',
  '?from=2026-10-31',
  '?to=2026-12-01',
  '?to=2026-11-31',
  '?to=',
  '?from=2026-11-20&to=2026-11-19',
  '?q=ok&service=nope',
  '?from=2026-11-01&unknown=1',
])('rejects the whole invalid URL %s', (query) => {
  expect(parseFilters(query, bounds)).toBeNull();
});
it('requires two full weeks, counting both endpoints', () => {
  expect(hasTwoWeeks({ from: bounds.from, to: '2026-11-13' })).toBe(false);
  expect(hasTwoWeeks({ from: bounds.from, to: '2026-11-14' })).toBe(true);
});
