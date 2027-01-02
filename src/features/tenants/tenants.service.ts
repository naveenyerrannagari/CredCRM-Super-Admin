import { apiClient } from '../../shared/api/client';
import { env } from '../../config/env';
import { dataSource } from '../../shared/api/dataSource';
import { RequestError } from '../../shared/api/errors';
import { accounts, type Account } from './tenants.mock';

// GET /tenants returns a direct JSON array where details may be null.
type ApiTenant = Omit<Account, 'details'> & { details?: Account['details'] | null };

export interface TenantOfferRequest {
  plan: string;
  cycle: string;
  base: number;
  tax: number;
}

export interface TenantDetailsRequest {
  contact: string;
  mobile: string;
  dialCode: string;
  email: string;
  gstin: string;
  city: string;
  region: string;
  address: string;
  apiAccess: boolean;
}

export interface TenantRequest {
  name: string;
  owner: string;
  wallet: number;
  status: Account['status'];
  offer: TenantOfferRequest;
  details: TenantDetailsRequest;
}

function normalizeTenant(row: ApiTenant): Account {
  return {
    ...row,
    details: row.details ?? undefined,
  };
}

export const loadTenants = dataSource<Account[]>(
  async (signal) => {
    signal.throwIfAborted();
    return accounts;
  },
  async (client, signal) => {
    const { data } = await client.get<ApiTenant[]>('/tenants', { signal });
    if (!Array.isArray(data)) return [];
    return data.map(normalizeTenant);
  },
);

export async function createTenant(payload: TenantRequest, signal?: AbortSignal): Promise<Account> {
  if (env.VITE_DATA_SOURCE !== 'api') {
    throw new RequestError('Tenant creation API is disabled in mock mode.');
  }
  const { data } = await apiClient.post<ApiTenant>('/tenants', payload, { signal });
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id.trim()) {
    throw new RequestError('Invalid response received from server.');
  }
  return normalizeTenant(data);
}
