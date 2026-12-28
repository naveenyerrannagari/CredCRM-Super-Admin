export type SubscriptionStatus = 'Active' | 'Trial active' | 'Pending' | 'Expired';
export type SubscriptionKind = 'Renewal' | 'Trial' | 'New';
export type BillingCycle = 'Monthly' | 'Yearly' | '7-day trial';
export type PaymentGateway = 'Razorpay' | 'Cashfree' | 'No charge';

export interface SubscriptionItem {
  id: string;
  tenantId: string;
  businessName: string;
  referenceId: string;
  plan: 'Basic' | 'Premium' | 'Professional' | 'Free Trial';
  cycle: BillingCycle;
  inclGst: number;
  credit: number;
  paid: number;
  gateway: PaymentGateway;
  gatewayPlanId: string;
  startDate: string; // ISO YYYY-MM-DD for filtering
  endDate: string; // ISO YYYY-MM-DD
  owner: string;
  status: SubscriptionStatus;
  kind: SubscriptionKind;
}

export type WalletTxStatus = 'Success' | 'Failed' | 'Pending';

export interface WalletTxItem {
  id: string;
  tenantId: string;
  businessName: string;
  referenceId: string;
  date: string; // ISO YYYY-MM-DD
  time: string;
  type: 'Recharge' | 'Debit';
  purpose: string;
  description: string;
  amount: number;
  balanceAfter: number;
  method: string;
  performedByRole: string;
  performedByName: string;
  status: WalletTxStatus;
  owner: string;
}

export interface SubscriptionsPayload {
  asOfDate: string;
  subscriptions: SubscriptionItem[];
  walletTransactions: WalletTxItem[];
}
