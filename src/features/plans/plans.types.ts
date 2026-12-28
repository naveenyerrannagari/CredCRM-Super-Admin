import type { IconName } from '../../shared/components/Icon';

export type PlanType = 'Free' | 'Basic' | 'Premium' | 'Professional' | 'Enterprise';
export type PlanBillingCycle = 'Trial' | 'Monthly' | 'Yearly' | 'Custom';
export type PlanStatus = 'Active' | 'Inactive';
export type PlanColorTheme = 'indigo' | 'purple' | 'blue' | 'teal' | 'amber';
export type PlanVisibility = 'public' | 'internal';

export interface PricingTier {
  id: string;
  name: string;
  type: PlanType;
  cycle: PlanBillingCycle;
  basePrice: number;
  durationDays: number;
  gstApplies: boolean;
  gstRate: number;
  activeTenants: number;
  status: PlanStatus;
  description?: string;
  colorTheme?: PlanColorTheme;
  customColor?: string;
  iconName?: IconName;
  visibility?: PlanVisibility;
  includeTrial?: boolean;
  trialDays?: number;
  seats?: number;
  unlimitedSeats?: boolean;
  bureauLimit?: string;
  walletMinBalance?: number;
  features?: string[];
  updatedAt?: string;
}

export interface PlansPayload {
  tiers: PricingTier[];
}
