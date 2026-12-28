import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadTenantProfile } from './tenantProfile.service';
import type { AddOnKey, TenantProfile } from './tenantProfile.types';
import { offers, type Account } from './tenants.mock';
import { useTenantAccounts } from './useTenantAccounts';

function nowLabel() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function useTenantProfile(tenantId: string | undefined) {
  const client = useQueryClient();
  const { data: accounts, update: updateAccount } = useTenantAccounts();
  const account = accounts.find((row) => row.id === tenantId);
  const queryKey = ['tenant-profile', tenantId] as const;

  const query = useQuery({
    queryKey,
    enabled: Boolean(account),
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: ({ signal }) => loadTenantProfile(account!, signal),
  });

  function patchProfile(updater: (current: TenantProfile) => TenantProfile) {
    client.setQueryData<TenantProfile>(queryKey, (current) =>
      current ? updater(current) : current,
    );
  }

  function syncAccount(patch: Partial<Omit<Account, 'id'>>) {
    if (!account) return;
    updateAccount(account.id, {
      name: account.name,
      digits: account.digits,
      status: account.status,
      details: account.details,
      remark: account.remark,
      offer: account.offer,
      used: account.used,
      seats: account.seats,
      owner: account.owner,
      wallet: account.wallet,
      days: account.days,
      ...patch,
    });
  }

  function updateFollowUp(input: { followUpAt: string; remark: string; owner: string }) {
    if (!account || !query.data) return;
    syncAccount({ remark: input.remark, owner: input.owner });
    patchProfile((current) => ({
      ...current,
      followUpAt: input.followUpAt,
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowLabel(),
          actor: 'Arjun Mehta',
          action: 'Follow-up updated',
          detail: `Remark: ${input.remark} · Assigned to ${input.owner}${
            input.followUpAt ? ` · Due ${input.followUpAt.replace('T', ' ')}` : ''
          }`,
        },
        ...current.activityLogs,
      ],
    }));
  }

  function toggleApiAccess(enabled: boolean) {
    if (!account || !query.data) return;
    syncAccount({
      details: account.details ? { ...account.details, apiAccess: enabled } : undefined,
    });
    patchProfile((current) => ({
      ...current,
      apiAccess: enabled,
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowLabel(),
          actor: 'Arjun Mehta',
          action: 'API access changed',
          detail: enabled ? 'Live API access enabled' : 'Live API access disabled',
        },
        ...current.activityLogs,
      ],
    }));
  }

  function upgradePlan(input: {
    offerIndex: number;
    effective: 'Immediately' | 'Next billing cycle';
  }) {
    const offer = offers[input.offerIndex];
    if (!account || !query.data || !offer) return;
    const total = Number((offer.base + offer.tax).toFixed(2));
    syncAccount({
      offer,
      days: offer.plan === 'Free Trial' ? account.days || 7 : 0,
      status: 'Active',
    });
    patchProfile((current) => ({
      ...current,
      currentPeriod:
        input.effective === 'Immediately'
          ? `${todayLabel()} (${offer.cycle})`
          : `Scheduled · ${offer.cycle}`,
      subscriptions: [
        {
          id: `SUB-${Date.now().toString().slice(-5)}`,
          plan: offer.plan,
          cycle: offer.cycle,
          period:
            input.effective === 'Immediately' ? `Started ${todayLabel()}` : 'Next billing cycle',
          amount: total,
          status:
            offer.plan === 'Free Trial'
              ? 'Trial'
              : input.effective === 'Immediately'
                ? 'Active'
                : 'Scheduled',
        },
        ...current.subscriptions,
      ],
      payments:
        total > 0
          ? [
              {
                id: `PAY-${Date.now().toString().slice(-5)}`,
                date: todayLabel(),
                description: `${offer.plan} Plan (${offer.cycle})`,
                method: 'Manual update',
                amount: total,
                status: input.effective === 'Immediately' ? 'Paid' : 'Pending',
              },
              ...current.payments,
            ]
          : current.payments,
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowLabel(),
          actor: 'Arjun Mehta',
          action: 'Plan updated',
          detail: `Switched to ${offer.plan} · ${offer.cycle} (${input.effective})`,
        },
        ...current.activityLogs,
      ],
    }));
  }

  function adjustWallet(input: { type: 'Recharge' | 'Debit'; amount: number; reason: string }) {
    if (!account || !query.data) return { ok: false as const, error: 'Account not found.' };
    const delta = input.type === 'Recharge' ? input.amount : -input.amount;
    const nextBalance = Number((account.wallet + delta).toFixed(2));
    if (nextBalance < 0) {
      return { ok: false as const, error: 'Debit amount exceeds available wallet balance.' };
    }
    syncAccount({ wallet: nextBalance });
    patchProfile((current) => ({
      ...current,
      walletTransactions: [
        {
          id: `WTX-${Date.now().toString().slice(-5)}`,
          date: todayLabel(),
          type: input.type,
          description: input.reason.trim() || `${input.type} by Super Admin`,
          amount: input.amount,
          balanceAfter: nextBalance,
        },
        ...current.walletTransactions,
      ],
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowLabel(),
          actor: 'Arjun Mehta',
          action: `Wallet ${input.type.toLowerCase()}`,
          detail: `₹${input.amount.toFixed(2)} — ${input.reason.trim() || 'Adjustment recorded'}`,
        },
        ...current.activityLogs,
      ],
    }));
    return { ok: true as const };
  }

  function saveAddOns(addOns: Record<AddOnKey, boolean>) {
    if (!query.data) return;
    const enabledCount = Object.values(addOns).filter(Boolean).length;
    patchProfile((current) => ({
      ...current,
      addOns: { ...addOns },
      activityLogs: [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowLabel(),
          actor: 'Arjun Mehta',
          action: 'Add-on settings saved',
          detail: `${enabledCount} of ${Object.keys(addOns).length} integrations enabled`,
        },
        ...current.activityLogs,
      ],
    }));
  }

  return {
    account,
    profile: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    updateFollowUp,
    toggleApiAccess,
    upgradePlan,
    adjustWallet,
    saveAddOns,
  };
}
