import { dataSource } from '../../shared/api/dataSource';
import { billingFixture } from './billing.mock';
import type { BillingPayload } from './billing.types';

// Connect the Spring Boot adapter once GET /billing/invoices is agreed.
export const loadBilling = dataSource<BillingPayload>(async (signal) => {
  signal.throwIfAborted();
  return billingFixture;
});
