import { useQuery, useQueryClient } from '@tanstack/react-query';
import { initialPlanFeatures } from './planFeatures.mock';
import type { PlanFeatureItem } from './planFeatures.types';

const key = ['plan-features'] as const;

export function usePlanFeatures() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: () => initialPlanFeatures,
    initialData: initialPlanFeatures,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  function addFeature(item: Omit<PlanFeatureItem, 'id'>) {
    const current = query.data ?? [];
    const nextNum = current.length
      ? Math.max(...current.map((f) => Number(f.id.replace(/\D/g, '')) || 0)) + 1
      : 1;
    const id = `PF-${String(nextNum).padStart(2, '0')}`;
    client.setQueryData<PlanFeatureItem[]>(key, [{ ...item, id }, ...current]);
    return id;
  }

  function updateFeature(id: string, patch: Omit<PlanFeatureItem, 'id'>) {
    const current = query.data ?? [];
    client.setQueryData<PlanFeatureItem[]>(
      key,
      current.map((item) => (item.id === id ? { ...patch, id } : item)),
    );
  }

  function toggleEnabled(id: string) {
    const current = query.data ?? [];
    client.setQueryData<PlanFeatureItem[]>(
      key,
      current.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    );
  }

  return { ...query, data: query.data ?? [], addFeature, updateFeature, toggleEnabled };
}
