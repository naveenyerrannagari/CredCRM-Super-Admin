import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import {
  createInvoiceRequest,
  loadBilling,
  updateInvoiceStatusRequest,
  type InvoiceRequest,
} from './billing.service';
import type { BillingPayload, InvoiceItem, InvoiceStatus } from './billing.types';

const key = ['billing'] as const;
const isApiMode = env.VITE_DATA_SOURCE === 'api';

export function useBilling() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadBilling(signal),
    staleTime: isApiMode ? 0 : Infinity,
    refetchOnMount: isApiMode ? 'always' : false,
    gcTime: Infinity,
  });

  function createInvoice(invoice: InvoiceItem) {
    client.setQueryData<BillingPayload>(key, (current) => {
      if (!current) return { asOfDate: '25 Dec 2026', invoices: [invoice] };
      return { ...current, invoices: [invoice, ...current.invoices] };
    });
  }

  function updateStatus(invoiceId: string, status: InvoiceStatus) {
    client.setQueryData<BillingPayload>(key, (current) => {
      if (!current) return current;
      return {
        ...current,
        invoices: current.invoices.map((inv) => (inv.id === invoiceId ? { ...inv, status } : inv)),
      };
    });
  }

  return { ...query, createInvoice, updateStatus };
}

export function useCreateInvoice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: InvoiceRequest) => createInvoiceRequest(payload),
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useUpdateInvoiceStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      updateInvoiceStatusRequest(id, status),
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
    },
  });
}
