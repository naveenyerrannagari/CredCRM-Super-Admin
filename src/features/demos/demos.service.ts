import { dataSource } from '../../shared/api/dataSource';
import { demosFixture } from './demos.mock';
import type { DemosPayload } from './demos.types';

export const loadDemos = dataSource<DemosPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return demosFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<DemosPayload>('/demos', { signal });
    return {
      asOfDate: data?.asOfDate ?? '',
      demos: Array.isArray(data?.demos) ? data.demos : [],
    };
  },
);
