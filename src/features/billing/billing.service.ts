import { dataSource } from '../../shared/api/dataSource';
import { billingFixture } from './billing.mock';
import type { BillingPayload } from './billing.types';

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
