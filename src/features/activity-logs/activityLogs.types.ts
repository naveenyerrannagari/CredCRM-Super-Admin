export type ActivityModule = 'Subscription' | 'Wallet';
export type ActivityRole = 'Super Admin' | 'Tenant Admin' | 'System';
export type ActivityStatus = 'Success' | 'Failed' | 'Warning';

export interface ActivityLogItem {
  id: string;
  tenantId: string;
  tenantName: string;
  module: ActivityModule;
  action: string;
  detail: string;
  role: ActivityRole;
  actorName: string;
  date: string; // ISO YYYY-MM-DD
  time: string;
  status: ActivityStatus;
  source: string;
}

export interface ActivityLogsPayload {
  asOfDate: string;
  logs: ActivityLogItem[];
}
