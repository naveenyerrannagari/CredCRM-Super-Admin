export type ReminderChannel = 'WhatsApp' | 'Email' | 'SMS';
export type ReminderStatus = 'Notified' | 'Not notified' | 'Scheduled';

export interface RenewalItem {
  id: string;
  tenantId: string;
  businessName: string;
  referenceId: string;
  plan: 'Basic' | 'Premium' | 'Professional' | 'Free Trial';
  cycle: 'Monthly' | 'Yearly' | '7 days';
  expiryDate: string; // e.g. 2026-12-25
  daysLeft: number; // 0 = Today
  inclGst: number;
  reminderStatus: ReminderStatus;
  lastReminderChannel?: ReminderChannel | 'Scheduled';
  lastReminderTime?: string;
}

export interface RenewalsPayload {
  asOfDate: string;
  windowLabel: string;
  items: RenewalItem[];
}
