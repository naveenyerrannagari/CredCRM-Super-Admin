import type { IconName } from '../../shared/components/Icon';
import type { Account, offers } from './tenants.mock';

export type AddOnKey =
  | 'whatsapp'
  | 'email'
  | 'bankAnalyser'
  | 'mobileToPan'
  | 'gstVerification'
  | 'creditBureau'
  | 'smsGateway';

export interface AddOnDefinition {
  key: AddOnKey;
  title: string;
  category: string;
  description: string;
  icon: IconName;
}

export interface BureauConfig {
  bureau: string;
  provider: string;
  baseFee: number;
  mobileReport: boolean;
  gstRate: number;
  panVerification: boolean;
  mobileToPanPrefill: 'Default' | 'Off';
}

export interface AnalyticsSummary {
  activeUsers: number;
  totalApplications: number;
  disbursedAmount: number;
  conversionRate: number;
  monthlyApplications: { month: string; count: number }[];
}

export interface SubscriptionRecord {
  id: string;
  plan: string;
  cycle: string;
  period: string;
  amount: number;
  status: 'Active' | 'Completed' | 'Trial' | 'Scheduled';
}

export interface PaymentRecord {
  id: string;
  date: string;
  description: string;
  method: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Refunded';
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface WalletTransaction {
  id: string;
  date: string;
  type: 'Recharge' | 'Debit';
  description: string;
  amount: number;
  balanceAfter: number;
}

export interface BankPerformanceRow {
  bank: string;
  applications: number;
  approved: number;
  disbursed: number;
  approvalRate: number;
}

export interface TenantProfile {
  tenantId: string;
  accountId: string;
  businessName: string;
  contactName: string;
  mobile: string;
  mobileFull?: string;
  email: string;
  emailFull?: string;
  gstin: string;
  gstinFull?: string;
  city: string;
  region: string;
  apiAccess: boolean;
  followUpAt: string;
  currentPeriod: string;
  addOns: Record<AddOnKey, boolean>;
  bureau: BureauConfig;
  analytics: AnalyticsSummary;
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
  activityLogs: ActivityLogEntry[];
  walletTransactions: WalletTransaction[];
  bankPerformance: BankPerformanceRow[];
}

export interface TenantProfileView {
  account: Account;
  profile: TenantProfile;
}

export type Offer = (typeof offers)[number];
