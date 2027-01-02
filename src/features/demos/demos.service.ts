import { env } from '../../config/env';
import { apiClient } from '../../shared/api/client';
import { dataSource } from '../../shared/api/dataSource';
import { RequestError } from '../../shared/api/errors';
import { demosFixture } from './demos.mock';
import type { DemoItem, DemosPayload } from './demos.types';

export interface DemoRequest {
  tenantId: string;
  date: string;
  time: string;
  contactName?: string;
  phone?: string;
  assignedTo: string;
  remarks?: string;
}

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

export async function createDemo(payload: DemoRequest, signal?: AbortSignal): Promise<DemoItem> {
  if (env.VITE_DATA_SOURCE !== 'api') {
    throw new RequestError('Demo scheduling API is disabled in mock mode.');
  }
  const { data } = await apiClient.post<DemoItem>('/demos', payload, { signal });
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id.trim()) {
    throw new RequestError('Invalid response received from server.');
  }
  return data;
}
