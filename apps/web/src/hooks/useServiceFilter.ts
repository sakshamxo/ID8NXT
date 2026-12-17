import { useEffect, useState, useSyncExternalStore } from 'react';
import { z } from 'zod';
import { createUsageQuerySchema, roster, type Bounds, type Service } from '@id8nxt/shared';

const searchSchema = z.string().trim().default('');
export function parseFilters(query: string, bounds: Bounds) {
  const params = new URLSearchParams(query);
  const fields = Object.fromEntries(params);
  if (Object.keys(fields).length !== params.size) return null;
  const { q, ...selection } = fields;
  const parsed = createUsageQuerySchema(bounds).safeParse(selection);
  if (!parsed.success) return null;
  return { ...parsed.data, q: searchSchema.parse(q) };
}
function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify);
  return () => window.removeEventListener('popstate', notify);
}
function navigate(changes: Record<string, string>, replace = false) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  url.search = url.searchParams.toString().replaceAll('%2C', ',');
  if (replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  window.dispatchEvent(new Event('popstate'));
}
export function useServiceFilter(bounds?: Bounds) {
  const query = useSyncExternalStore(subscribe, () => location.search);
  const parsed = bounds ? parseFilters(query, bounds) : undefined;
  const invalid = parsed === null;
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    if (invalid) {
      history.replaceState(null, '', location.pathname + location.hash);
      window.dispatchEvent(new Event('popstate'));
      setNotice(true);
    }
  }, [invalid]);
  const range =
    parsed && (parsed.from !== bounds?.from || parsed.to !== bounds.to)
      ? { from: parsed.from, to: parsed.to }
      : undefined;
  return {
    selected: parsed?.services ?? roster,
    range,
    q: parsed?.q ?? '',
    notice,
    apply: (next: Service[]) => {
      setNotice(false);
      navigate({ service: next.length === roster.length ? '' : next.join(',') });
    },
    setRange: ({ from, to }: Bounds) => {
      setNotice(false);
      const full = from === bounds?.from && to === bounds.to;
      navigate({ from: full ? '' : from, to: full ? '' : to });
    },
    search: (q: string) => {
      setNotice(false);
      navigate({ q: q.trim() }, true);
    },
  };
}
