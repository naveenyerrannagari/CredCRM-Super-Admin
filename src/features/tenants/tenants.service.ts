import { dataSource } from '../../shared/api/dataSource';
import { accounts, type Account } from './tenants.mock';

// GET /tenants returns a direct JSON array where details may be null.
type ApiTenant = Omit<Account, 'details'> & { details?: Account['details'] | null };

export const loadTenants = dataSource<Account[]>(
  async (signal) => {
    signal.throwIfAborted();
    return accounts;
  },
  async (client, signal) => {
    const { data } = await client.get<ApiTenant[]>('/tenants', { signal });
    if (!Array.isArray(data)) return [];
    return data.map((row) => ({
      ...row,
      details: row.details ?? undefined,
    }));
  },
);
