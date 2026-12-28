import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accounts, type Account } from './tenants.mock';

const key = ['tenant-accounts'] as const;
export function useTenantAccounts() {
  const client = useQueryClient();
  // Keep mock edits across protected routes. Logout clears this in-memory cache.
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => accounts,
    initialData: accounts,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  function create(values: Omit<Account, 'id'>) {
    const id = 'TEN-' + (Math.max(...data.map((row) => Number(row.id.slice(4)))) + 1);
    client.setQueryData(key, [{ ...values, id }, ...data]);
    return id;
  }
  function update(id: string, values: Omit<Account, 'id'>) {
    client.setQueryData(
      key,
      data.map((row) => (row.id === id ? { ...row, ...values, id } : row)),
    );
  }
  return { data, create, update };
}
