import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadRenewals } from './renewals.service';
import type { ReminderChannel, RenewalsPayload } from './renewals.types';

const key = ['renewals'] as const;

export function useRenewals() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => loadRenewals(signal),
    staleTime: Infinity,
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
