import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import { createDemo, loadDemos, type DemoRequest } from './demos.service';
import type { DemoItem, DemosPayload } from './demos.types';

const key = ['demos'] as const;
const isApiMode = env.VITE_DATA_SOURCE === 'api';

export function useDemos() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadDemos(signal),
    staleTime: isApiMode ? 0 : Infinity,
    refetchOnMount: isApiMode ? 'always' : false,
    gcTime: Infinity,
  });

  function scheduleDemo(demo: DemoItem) {
    client.setQueryData<DemosPayload>(key, (current) => {
      if (!current) return { asOfDate: '2026-12-25', demos: [demo] };
      return { ...current, demos: [demo, ...current.demos] };
    });
  }

  function updateDemo(id: string, patch: Partial<DemoItem>) {
    client.setQueryData<DemosPayload>(key, (current) => {
      if (!current) return current;
      return {
        ...current,
        demos: current.demos.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      };
    });
  }

  return { ...query, scheduleDemo, updateDemo };
}

export function useScheduleDemo() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: DemoRequest) => createDemo(payload),
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });
}
