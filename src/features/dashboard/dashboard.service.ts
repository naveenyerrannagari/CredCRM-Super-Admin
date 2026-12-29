import { dataSource } from '../../shared/api/dataSource';
import { growth, metrics, plans, reportDate } from './dashboard.mock';
import type { DashboardPayload } from './dashboard.types';

export const loadDashboard = dataSource<DashboardPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return {
      reportDate,
      metrics: [...metrics],
      growth: [...growth],
      plans: [...plans],
    };
  },
  async (client, signal) => {
    const { data } = await client.get<DashboardPayload>('/dashboard', { signal });
    return {
      reportDate: data?.reportDate ?? '',
      metrics: Array.isArray(data?.metrics) ? data.metrics : [],
      growth: Array.isArray(data?.growth) ? data.growth : [],
      plans: Array.isArray(data?.plans) ? data.plans : [],
    };
  },
);
