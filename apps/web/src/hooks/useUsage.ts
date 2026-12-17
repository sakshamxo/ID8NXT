import { useQuery } from '@tanstack/react-query';
import { getSnapshot } from '../api/usage.js';
export function useUsage() {
  return useQuery({
    queryKey: ['usage'],
    queryFn: getSnapshot,
    staleTime: Infinity,
    retry: false,
  });
}
