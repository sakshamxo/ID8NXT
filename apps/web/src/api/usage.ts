import { usageResponseSchema } from '@id8nxt/shared';
export async function getSnapshot() {
  const response = await fetch('/api/usage');
  if (!response.ok) throw new Error('Usage unavailable');
  return usageResponseSchema.parse(await response.json());
}
