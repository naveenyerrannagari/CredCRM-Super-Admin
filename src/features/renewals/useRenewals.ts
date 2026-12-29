import { useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import { loadRenewals } from './renewals.service';
import type { ReminderChannel, RenewalsPayload } from './renewals.types';

const key = ['renewals'] as const;
const isApiMode = env.VITE_DATA_SOURCE === 'api';

export function useRenewals() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadRenewals(signal),
    staleTime: isApiMode ? 0 : Infinity,
    refetchOnMount: isApiMode ? 'always' : false,
    gcTime: Infinity,
  });

  function sendReminder(ids: string[], channel: ReminderChannel) {
    client.setQueryData<RenewalsPayload>(key, (current) => {
      if (!current) return current;
      return {
        ...current,
        items: current.items.map((item) =>
          ids.includes(item.id)
            ? {
                ...item,
                reminderStatus: 'Notified',
                lastReminderChannel: channel,
                lastReminderTime: 'Just now',
              }
            : item,
        ),
      };
    });
  }

  function completeRenewal(id: string) {
    client.setQueryData<RenewalsPayload>(key, (current) => {
      if (!current) return current;
      return {
        ...current,
        items: current.items.filter((item) => item.id !== id),
      };
    });
  }

  return { ...query, sendReminder, completeRenewal };
}
