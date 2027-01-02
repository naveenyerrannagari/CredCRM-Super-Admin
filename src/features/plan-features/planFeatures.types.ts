export type PlanVersionCode = 'PV-BASIC-1' | 'PV-PREMIUM-1' | 'PV-PRO-1';
export type ResetPeriod = 'NONE' | 'SUBSCRIPTION_PERIOD' | 'MONTHLY' | 'YEARLY';

export interface PlanFeatureItem {
  id: string;
  planVersion: PlanVersionCode | string;
  feature: string;
  enabled: boolean;
  limit: number | null;
  includedCredits: number | null;
  perOperation: number | null;
  resetPeriod: ResetPeriod;
}
