import { dataSource } from '../../shared/api/dataSource';
import { renewalsFixture } from './renewals.mock';
import type { RenewalsPayload } from './renewals.types';

export const loadRenewals = dataSource<RenewalsPayload>(
  async (signal) => {
    signal.throwIfAborted();
    return renewalsFixture;
  },
  async (client, signal) => {
    const { data } = await client.get<RenewalsPayload>('/renewals', { signal });
    return {
      asOfDate: data?.asOfDate ?? '',
      windowLabel: data?.windowLabel ?? '',
      items: Array.isArray(data?.items) ? data.items : [],
    };
  },
);
