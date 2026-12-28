import { dataSource } from '../../shared/api/dataSource';
import { subscriptionsFixture } from './subscriptions.mock';
import type { SubscriptionsPayload } from './subscriptions.types';

// Connect the Spring Boot adapter once GET /subscriptions is agreed.
export const loadSubscriptions = dataSource<SubscriptionsPayload>(async (signal) => {
  signal.throwIfAborted();
  return subscriptionsFixture;
});
