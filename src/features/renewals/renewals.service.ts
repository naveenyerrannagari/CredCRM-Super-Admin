import { dataSource } from '../../shared/api/dataSource';
import { renewalsFixture } from './renewals.mock';
import type { RenewalsPayload } from './renewals.types';

// Connect the Spring Boot adapter once GET /renewals is agreed.
export const loadRenewals = dataSource<RenewalsPayload>(async (signal) => {
  signal.throwIfAborted();
  return renewalsFixture;
});
