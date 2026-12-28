import { dataSource } from '../../shared/api/dataSource';
import { demosFixture } from './demos.mock';
import type { DemosPayload } from './demos.types';

// Connect the Spring Boot adapter once GET /demos is agreed.
export const loadDemos = dataSource<DemosPayload>(async (signal) => {
  signal.throwIfAborted();
  return demosFixture;
});
