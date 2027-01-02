import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import { createTenant, loadTenants, type TenantRequest } from './tenants.service';
import { accounts, type Account } from './tenants.mock';

const key = ['tenant-accounts'] as const;
const isApiMode = env.VITE_DATA_SOURCE === 'api';

export function useTenantAccounts(options: { enabled?: boolean } = {}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadTenants(signal),
    initialData: isApiMode ? undefined : accounts,
    enabled: options.enabled ?? true,
    staleTime: isApiMode ? 0 : Infinity,
    refetchOnMount: isApiMode ? 'always' : false,
    gcTime: Infinity,
  });
  const data = query.data ?? [];
  function create(values: Omit<Account, 'id'>) {
    const nextNum = data.length
      ? Math.max(...data.map((row) => Number(row.id.replace(/\D/g, '')) || 0)) + 1
      : 1;
    const id = 'TEN-' + nextNum;
    client.setQueryData(key, [{ ...values, id }, ...data]);
    return id;
  }
  function update(id: string, values: Omit<Account, 'id'>) {
    client.setQueryData(
      key,
      data.map((row) => (row.id === id ? { ...row, ...values, id } : row)),
    );
  }
  return {
    ...query,
    data,
    create,
    update,
  };
}

export function useCreateTenant() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: TenantRequest) => createTenant(payload),
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: ['subscriptions'] }),
        client.invalidateQueries({ queryKey: ['renewals'] }),
        client.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });
}
