import { useQuery } from '@tanstack/react-query';
import type { Bounds } from '@id8nxt/shared';
import { getSnapshot } from '../api/usage.js';
export function useUsage(range?: Bounds, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['usage', range],
    queryFn: () => getSnapshot(range),
    staleTime: Infinity,
    retry: false,
  });
}
