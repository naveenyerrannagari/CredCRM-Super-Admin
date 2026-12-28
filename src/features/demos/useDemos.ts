import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadDemos } from './demos.service';
import type { DemoItem, DemosPayload } from './demos.types';

const key = ['demos'] as const;

export function useDemos() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadDemos(signal),
    staleTime: Infinity,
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
