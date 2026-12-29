import { useQuery } from '@tanstack/react-query';
import { loadDashboard } from './dashboard.service';

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'] as const,
    queryFn: ({ signal }) => loadDashboard(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
