import { useQuery } from '@tanstack/react-query';
import { loadActivityLogs } from './activityLogs.service';

export function useActivityLogs() {
  return useQuery({
    queryKey: ['activity-logs'] as const,
    queryFn: ({ signal }) => loadActivityLogs(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
