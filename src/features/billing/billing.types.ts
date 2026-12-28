export type InvoiceStatus = 'Paid' | 'Unpaid' | 'Overdue';
export type InvoicePlan = 'Basic' | 'Premium' | 'Professional';
export type InvoiceCycle = 'Monthly' | 'Yearly';

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  businessName: string;
  accountId: string;
  gstin: string;
  plan: InvoicePlan;
  cycle: InvoiceCycle;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  invoiceDate: string; // ISO YYYY-MM-DD
  status: InvoiceStatus;
}

export interface BillingPayload {
  asOfDate: string;
  invoices: InvoiceItem[];
}
