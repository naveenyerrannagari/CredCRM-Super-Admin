import { useQuery } from '@tanstack/react-query';
import { loadSubscriptions } from './subscriptions.service';

export function useSubscriptions() {
  return useQuery({
    queryKey: ['subscriptions'] as const,
    queryFn: ({ signal }) => loadSubscriptions(signal),
  });
}
