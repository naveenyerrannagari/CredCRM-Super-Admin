import { dataSource } from '../../shared/api/dataSource';
import { activityLogsFixture } from './activityLogs.mock';
import type { ActivityLogsPayload } from './activityLogs.types';

export const loadActivityLogs = dataSource<ActivityLogsPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return activityLogsFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<ActivityLogsPayload>('/activity-logs', { signal });
    return {
      asOfDate: data?.asOfDate ?? '',
      logs: Array.isArray(data?.logs) ? data.logs : [],
    };
  },
);
