import { dataSource } from '../../shared/api/dataSource';
import { plansFixture } from './plans.mock';
import type { PlansPayload } from './plans.types';

// Connect the Spring Boot adapter once GET /plans is agreed.
export const loadPlans = dataSource<PlansPayload>(async (signal) => {
  signal.throwIfAborted();
  return plansFixture;
});
