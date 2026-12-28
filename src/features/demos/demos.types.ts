export type DemoStatus = 'Booked' | 'Assigned' | 'Completed';
export type ConversionIntent =
  'Ready to Convert' | 'Under Review' | 'Pending Demo' | 'Interested' | 'Not Interested';

export interface DemoItem {
  id: string;
  tenantId: string;
  businessName: string;
  referenceId: string;
  date: string; // ISO YYYY-MM-DD (2026-12-25 = Today)
  time: string;
  contactName: string;
  phone: string;
  assignedTo: string;
  status: DemoStatus;
  intent: ConversionIntent;
  remarks: string;
}

export interface DemosPayload {
  asOfDate: string;
  demos: DemoItem[];
}
