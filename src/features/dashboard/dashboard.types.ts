import type { IconName } from '../../shared/components/Icon';

export interface DashboardMetric {
  title: string;
  value: number;
  icon?: IconName | string;
  badge?: string;
  change?: string;
  note: string;
}

export interface MonthCount {
  month: string;
  count: number;
}

export interface PlanCount {
  name: string;
  count: number;
  color: string;
}

export interface DashboardPayload {
  reportDate: string;
  metrics: DashboardMetric[];
  growth: MonthCount[];
  plans: PlanCount[];
}
