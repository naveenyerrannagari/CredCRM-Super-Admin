import { dataSource } from '../../shared/api/dataSource';
import { activityLogsFixture } from './activityLogs.mock';
import type { ActivityLogsPayload } from './activityLogs.types';

// Connect the Spring Boot adapter once GET /activity-logs is agreed.
export const loadActivityLogs = dataSource<ActivityLogsPayload>(async (signal) => {
  signal.throwIfAborted();
  return activityLogsFixture;
});
