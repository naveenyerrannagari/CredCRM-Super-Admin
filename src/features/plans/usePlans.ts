import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadPlans } from './plans.service';
import type { PlansPayload, PlanStatus, PricingTier } from './plans.types';

const key = ['plans'] as const;

export function usePlans() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadPlans(signal),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  function toggleStatus(planId: string) {
    client.setQueryData<PlansPayload>(key, (current) => {
      if (!current) return current;
      return {
        tiers: current.tiers.map((tier) =>
          tier.id === planId
            ? { ...tier, status: (tier.status === 'Active' ? 'Inactive' : 'Active') as PlanStatus }
            : tier,
        ),
      };
    });
  }

  function createTier(tier: PricingTier) {
    client.setQueryData<PlansPayload>(key, (current) => {
      if (!current) return { tiers: [tier] };
      return { tiers: [...current.tiers, tier] };
    });
  }

  function updateTier(planId: string, patch: PricingTier) {
    client.setQueryData<PlansPayload>(key, (current) => {
      if (!current) return current;
      return {
        tiers: current.tiers.map((tier) => (tier.id === planId ? patch : tier)),
      };
    });
  }

  return { ...query, toggleStatus, createTier, updateTier };
}
