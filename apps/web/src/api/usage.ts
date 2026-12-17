import { usageResponseSchema, type Bounds } from '@id8nxt/shared';
export async function getSnapshot(range?: Bounds) {
  const query = range ? '?' + new URLSearchParams({ from: range.from, to: range.to }) : '';
  const response = await fetch('/api/usage' + query);
  if (!response.ok) throw new Error('Usage unavailable');
  return usageResponseSchema.parse(await response.json());
}
