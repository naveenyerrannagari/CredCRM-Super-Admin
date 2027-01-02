import { env } from '../../config/env';
import { apiClient } from '../../shared/api/client';
import { dataSource } from '../../shared/api/dataSource';
import { RequestError } from '../../shared/api/errors';
import { billingFixture } from './billing.mock';
import type {
  BillingPayload,
  InvoiceCycle,
  InvoiceItem,
  InvoicePlan,
  InvoiceStatus,
} from './billing.types';

export interface InvoiceRequest {
  tenantId: string;
  plan: InvoicePlan;
  cycle: InvoiceCycle;
  status?: InvoiceStatus;
}

export interface InvoiceStatusRequest {
  status: InvoiceStatus;
}

export const loadBilling = dataSource<BillingPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return billingFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<BillingPayload>('/billing/invoices', { signal });
    return {
      asOfDate: data?.asOfDate ?? '',
      invoices: Array.isArray(data?.invoices) ? data.invoices : [],
    };
  },
);

export async function createInvoiceRequest(
  payload: InvoiceRequest,
  signal?: AbortSignal,
): Promise<InvoiceItem> {
  if (env.VITE_DATA_SOURCE !== 'api') {
    throw new RequestError('Generate invoice API is disabled in mock mode.');
  }
  const { data } = await apiClient.post<InvoiceItem>('/billing/invoices', payload, { signal });
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id.trim()) {
    throw new RequestError('Invalid response received from server.');
  }
  return data;
}

export async function updateInvoiceStatusRequest(
  id: string,
  status: InvoiceStatus,
  signal?: AbortSignal,
): Promise<InvoiceItem> {
  if (env.VITE_DATA_SOURCE !== 'api') {
    throw new RequestError('Update invoice status API is disabled in mock mode.');
  }
  const body: InvoiceStatusRequest = { status };
  const { data } = await apiClient.patch<InvoiceItem>(
    `/billing/invoices/${encodeURIComponent(id)}/status`,
    body,
    { signal },
  );
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id.trim()) {
    throw new RequestError('Invalid response received from server.');
  }
  return data;
}
