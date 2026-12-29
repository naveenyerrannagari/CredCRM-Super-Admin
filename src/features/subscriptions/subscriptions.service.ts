import { dataSource } from '../../shared/api/dataSource';
import { subscriptionsFixture } from './subscriptions.mock';
import type { SubscriptionsPayload } from './subscriptions.types';

export const loadSubscriptions = dataSource<SubscriptionsPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return subscriptionsFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<SubscriptionsPayload>('/subscriptions', { signal });
    return {
      asOfDate: data?.asOfDate ?? '',
      subscriptions: Array.isArray(data?.subscriptions) ? data.subscriptions : [],
      walletTransactions: Array.isArray(data?.walletTransactions) ? data.walletTransactions : [],
    };
  },
);
