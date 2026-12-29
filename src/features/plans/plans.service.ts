import { dataSource } from '../../shared/api/dataSource';
import { plansFixture } from './plans.mock';
import type { PlansPayload } from './plans.types';

export const loadPlans = dataSource<PlansPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return plansFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<PlansPayload>('/plans', { signal });
    return {
      tiers: Array.isArray(data?.tiers) ? data.tiers : [],
    };
  },
);
