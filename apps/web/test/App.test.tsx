// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanSnapshot, createUsageQuerySchema, roster, usage } from '@id8nxt/shared';
import records from '../../../data/service-usage.json' with { type: 'json' };
import { App } from '../src/app/App.js';

const source = cleanSnapshot(records);
const snapshot = usage(source, createUsageQuerySchema(source.bounds).parse({}));
function mount(query = '', payload: unknown = snapshot) {
  history.replaceState(null, '', '/' + query);
  const fetch = vi.fn().mockImplementation(async (url: string) => {
    const params = new URL(url, location.href).searchParams;
    if (!params.size) return Response.json(payload);
    const selection = createUsageQuerySchema(source.bounds).parse(Object.fromEntries(params));
    return Response.json(usage(source, selection));
  });
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(
        private notify: (entries: { contentRect: { width: number; height: number } }[]) => void,
      ) {}
      observe() {
        this.notify([{ contentRect: { width: 120, height: 32 } }]);
      }
      disconnect() {}
    },
  );
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
  return fetch;
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('shows the decision, four metrics, ranked services, gaps, and the entire audit immediately', async () => {
  const fetch = mount();
  expect(screen.getByText('Loading service health…')).toBeTruthy();
  const table = await screen.findByRole('table');
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/usage');
  const decision = screen.getByRole('status').textContent;
  expect(decision).toMatch(/^1 needs attention · 7 stable/);
  for (const phrase of [
    'Investigate search',
    '0.84% → 2.70%',
    '264 → 1,102',
    '7/7 days',
    'Worse since Oct 21',
    'search traffic −2.6%, so not a load problem',
  ])
    expect(decision).toContain(phrase);
  expect(decision).not.toContain('Fleet traffic');
  const metrics = screen.getAllByRole('article');
  expect(metrics).toHaveLength(4);
  for (const [i, value] of ['10.5M', '0.60%', '1,389', '$3,974.71'].entries())
    expect(metrics[i]?.textContent).toContain(value);
  for (const i of [0, 1, 3]) {
    const label = within(metrics[i]!).getByText('Prior week: 1 day missing');
    expect(label.closest('[hidden], [role="tooltip"], .sr-only')).toBeNull();
    expect(metrics[i]?.textContent).not.toContain('This week:');
  }
  expect(metrics[2]?.textContent).not.toContain('missing');
  expect(metrics[0]?.textContent).toContain('flat');
  expect(metrics[1]?.textContent).toContain('+0.28 pp vs prior week');
  expect(metrics[3]?.textContent).toContain('+1.5%');
  expect(
    screen.getByRole('button', {
      name: 'Requests comparison',
      description: /55\/56 weekday pairs/,
    }),
  ).toBeTruthy();
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(metrics[0]?.textContent).toContain('9,890,466 → 9,891,400');
  const names = within(table)
    .getAllByRole('rowheader')
    .map((el) => el.textContent);
  expect(names[0]).toBe('search');
  expect(names.sort()).toEqual([...roster].sort());
  expect(within(table).getAllByRole('img')).toHaveLength(16);
  const chart = within(table).getByRole('img', { name: /^web-gateway Daily p95/ });
  expect(chart.getAttribute('aria-label')).toContain('Oct 19 missing');
  expect(chart.querySelector('path')?.getAttribute('d')?.match(/M/g)).toHaveLength(2);
  expect(chart.querySelectorAll('rect')).toHaveLength(8);
  expect(table.querySelectorAll('svg .flagged')).toHaveLength(14);
  const quality = screen.getByRole('region', { name: 'Data quality' });
  expect(within(quality).getAllByRole('listitem')).toHaveLength(7);
  for (const phrase of [
    '#151',
    '588,035',
    'collides with #146',
    'web-gateway ranges',
    '−$130.28 withheld',
    '#37',
    '#113',
    'gap retained',
    'duplicate #90 removed',
    'reordered',
  ])
    expect(quality.textContent).toContain(phrase);
});

it('applies multiple services by URL without re-fetching or hiding held records', async () => {
  const user = userEvent.setup();
  const fetch = mount('?service=search');
  await screen.findByRole('table');
  expect(screen.getAllByRole('rowheader')).toHaveLength(1);
  const trigger = screen.getByRole('button', { name: /Filter services/ });
  await user.click(trigger);
  await user.click(screen.getByText('Clear all'));
  expect(screen.getByText(/No services selected/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Apply filter' }).hasAttribute('disabled')).toBe(true);
  await user.click(screen.getByLabelText('ledger'));
  await user.click(screen.getByLabelText('auth-api'));
  await user.click(screen.getByText('Apply filter'));
  expect(document.activeElement).toEqual(trigger);
  expect(location.search).toBe('?service=ledger,auth-api');
  expect(screen.getAllByRole('rowheader')).toHaveLength(2);
  expect(screen.getByRole('status').textContent).toContain('All 2 stable');
  expect(screen.getByText('No service crossed a worsening threshold.')).toBeTruthy();
  expect(screen.getByRole('region', { name: 'Data quality' }).textContent).toContain('#151');
  expect(fetch).toHaveBeenCalledTimes(1);
});
it.each(['?service=bad', '?service=', '?service=search&service=ledger', '?extra=1'])(
  'resets %s to a valid view with a notice',
  async (query) => {
    mount(query);
    await screen.findByRole('table');
    expect(location.search).toBe('');
    expect(screen.getByText(/Invalid filters/)).toBeTruthy();
    expect(screen.getAllByRole('rowheader')).toHaveLength(8);
  },
);
it('allows retry after a malformed response', async () => {
  const fetch = mount('', {});
  await screen.findByRole('alert');
  fetch.mockResolvedValueOnce(Response.json(snapshot));
  await userEvent.click(screen.getByText('Retry'));
  await screen.findByRole('table');
  expect(fetch).toHaveBeenCalledTimes(2);
});
it('keeps insufficient evidence distinct from a clear result', async () => {
  const small = cleanSnapshot(records.slice(0, 8));
  mount('', usage(small, createUsageQuerySchema(small.bounds).parse({})));
  await screen.findByRole('table');
  expect(screen.getByRole('status').textContent).toContain('Not enough data');
  expect(screen.queryByText(/No service crossed/)).toBeNull();
});

it('reveals comparison details to keyboard users and dismisses on Escape', async () => {
  const user = userEvent.setup();
  mount();
  const button = await screen.findByRole('button', { name: 'Requests comparison' });
  await user.click(button);
  expect(screen.getByRole('tooltip').textContent).toContain('9,890,466 → 9,891,400');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it.each(['26', '24', '18'])(
  'suppresses all comparisons for short ranges starting Oct %s',
  async (day) => {
    const dates = '?from=2026-10-' + day + '&to=2026-10-30';
    const fetch = mount(dates);
    const table = await screen.findByRole('table');
    expect(fetch).toHaveBeenLastCalledWith('/api/usage' + dates);
    const message = 'Not enough data for a weekly comparison';
    const cards = screen.getAllByRole('article');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(cards).toHaveLength(4);
    expect(rows).toHaveLength(8);
    for (const el of [...cards, ...rows]) expect(el.textContent).toContain(message);
    expect(screen.getByRole('status').textContent).toMatch(/^8 not enough data/);
    expect(screen.getByRole('status').textContent).toContain(message);
    expect(screen.queryByText(/Stable|Worsening|vs prior week/)).toBeNull();
    expect(screen.queryByRole('button', { name: /comparison/ })).toBeNull();
    expect(table.querySelectorAll('.flagged')).toHaveLength(0);
    if (day === '26') expect(table.textContent).toContain('Requests · 5d');
  },
);
it('uses bounded presets, preserves the service filter and restores comparisons at 14 days', async () => {
  const user = userEvent.setup();
  mount('?service=search');
  const dateButton = await screen.findByRole('button', { name: /Date range/ });
  await user.click(dateButton);
  expect(screen.getByLabelText('From').getAttribute('min')).toBe(snapshot.snapshot.from);
  expect(screen.getByLabelText('To').getAttribute('max')).toBe(snapshot.snapshot.to);
  await user.click(screen.getByText('Last 14 days'));
  await screen.findByRole('table');
  expect(location.search).toBe('?service=search&from=2026-10-17&to=2026-10-30');
  expect(screen.getByRole('status').textContent).toContain('Investigate search');
  expect(screen.getAllByRole('rowheader')).toHaveLength(1);
});
it('searches the list by region without changing the decision or quality strip', async () => {
  const user = userEvent.setup();
  const fetch = mount('?q=EU-west');
  await screen.findByRole('table');
  expect(screen.getAllByRole('rowheader').map((r) => r.textContent)).toEqual(['reports']);
  const quality = screen.getByRole('region', { name: 'Data quality' }).textContent;
  const search = screen.getByRole('searchbox');
  await user.clear(search);
  await user.type(search, 'xyz');
  expect(location.search).toBe('?q=EU-west');
  await screen.findByText("No services match 'xyz'");
  expect(location.search).toBe('?q=xyz');
  expect(screen.getByText(/Investigate/)).toBeTruthy();
  expect(screen.getByRole('region', { name: 'Data quality' }).textContent).toBe(quality);
  await user.click(screen.getByText('Clear search'));
  expect(screen.getAllByRole('rowheader')).toHaveLength(8);
  expect(location.search).toBe('');
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('shows fleet traffic when all services are stable', async () => {
  mount('?to=2026-10-14');
  await screen.findByRole('table');
  const banner = screen.getByRole('status').textContent;
  expect(banner).toMatch(/^All 8 stable/);
  expect(banner).toContain('Fleet traffic');
  expect(banner).not.toContain('search traffic');
});
it('does not dismiss load when the flagged service has more requests', async () => {
  const days = source.days.map((day) =>
    day.service === 'search' && day.date >= snapshot.cards.from
      ? { ...day, requests: day.requests! * 2, errors: day.errors! * 2 }
      : day,
  );
  mount('', usage({ ...source, days }, snapshot.selection));
  await screen.findByRole('table');
  const banner = screen.getByRole('status').textContent;
  expect(banner).toContain('search traffic +94.8%');
  expect(banner).not.toContain('not a load problem');
  expect(banner).not.toContain('Fleet traffic');
});
it('labels independent gaps in both weeks even when the same weekday is missing', async () => {
  const days = source.days.filter((d) => !(d.service === 'web-gateway' && d.date === '2026-10-26'));
  mount('', usage({ ...source, days }, snapshot.selection));
  await screen.findByRole('table');
  const [requests] = screen.getAllByRole('article');
  expect(requests?.textContent).toContain('This week: 1 day missing');
  expect(requests?.textContent).toContain('Prior week: 1 day missing');
});
it('uses the flagged service’s paired requests and counts insufficient services separately', async () => {
  const days = source.days.filter(
    (d) =>
      !(d.service === 'search' && d.date === '2026-10-17') &&
      !(d.service === 'reports' && d.date >= '2026-10-29'),
  );
  mount('', usage({ ...source, days }, snapshot.selection));
  await screen.findByRole('table');
  const banner = screen.getByRole('status').textContent;
  expect(banner).toContain('1 needs attention · 6 stable · 1 not enough data');
  expect(banner).toContain('search traffic −1.8%');
});
it('labels a current-only week gap without implying the prior week is incomplete', async () => {
  mount('?service=web-gateway&to=2026-10-23');
  await screen.findByRole('table');
  for (const card of screen.getAllByRole('article')) {
    expect(card.textContent).toContain('This week: 1 day missing');
    expect(card.textContent).not.toContain('Prior week:');
  }
});
