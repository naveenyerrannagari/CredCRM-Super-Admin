import { useEffect, useRef, useState } from 'react';
import type { ReminderChannel, RenewalItem } from './renewals.types';

const paidPlans = [
  { name: 'Basic', monthly: 588.82, yearly: 5888.2 },
  { name: 'Premium', monthly: 1178.82, yearly: 11788.2 },
  { name: 'Professional', monthly: 1768.82, yearly: 17688.2 },
] as const;

const formatInr = (value: number) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function NotifyDialog({
  targets,
  close,
  onSend,
}: {
  targets: RenewalItem[];
  close: () => void;
  onSend: (channel: ReminderChannel) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [channel, setChannel] = useState<ReminderChannel>('WhatsApp');
  useEffect(() => {
    const dialog = ref.current!;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);

  const title =
    targets.length === 1
      ? `Send reminder · ${targets[0]!.businessName}`
      : `Send bulk reminder (${targets.length} tenants)`;

  return (
    <dialog ref={ref} className="rn-dialog" onCancel={close} aria-labelledby="rn-notify-title">
      <div className="rn-dialog-head">
        <h2 id="rn-notify-title">{title}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <p className="rn-dialog-copy">
        Choose the notification channel to send the renewal reminder.
      </p>
      <div className="rn-channels" role="radiogroup" aria-label="Reminder channel">
        {(['WhatsApp', 'Email', 'SMS'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={channel === option}
            onClick={() => setChannel(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="rn-dialog-foot">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="rn-btn-primary"
          onClick={() => {
            onSend(channel);
            close();
          }}
        >
          Send via {channel}
        </button>
      </div>
    </dialog>
  );
}

export function RenewActionDialog({
  item,
  close,
  onConfirm,
}: {
  item: RenewalItem;
  close: () => void;
  onConfirm: (plan: string, cycle: 'Monthly' | 'Yearly') => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const isTrial = item.plan === 'Free Trial';
  const [selectedPlan, setSelectedPlan] = useState<string>(isTrial ? 'Basic' : item.plan);
  const [selectedCycle, setSelectedCycle] = useState<'Monthly' | 'Yearly'>(
    item.cycle === 'Yearly' ? 'Yearly' : 'Monthly',
  );

  useEffect(() => {
    const dialog = ref.current!;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);

  const planObj = paidPlans.find((p) => p.name === selectedPlan) ?? paidPlans[0];
  const total = selectedCycle === 'Yearly' ? planObj.yearly : planObj.monthly;

  return (
    <dialog ref={ref} className="rn-dialog" onCancel={close} aria-labelledby="rn-renew-title">
      <div className="rn-dialog-head">
        <h2 id="rn-renew-title">
          {isTrial ? 'Convert trial' : 'Renew plan'} · {item.businessName}
        </h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <div className="rn-form-grid">
        <label>
          <span>Plan</span>
          <select value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value)}>
            {paidPlans.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Billing cycle</span>
          <select
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value as 'Monthly' | 'Yearly')}
          >
            <option value="Monthly">Monthly</option>
            <option value="Yearly">Yearly</option>
          </select>
        </label>
      </div>

      <div className="rn-total-box">
        <span>Total incl. 18% GST</span>
        <strong>{formatInr(total)}</strong>
      </div>

      <div className="rn-dialog-foot">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="rn-btn-primary"
          onClick={() => {
            onConfirm(selectedPlan, selectedCycle);
            close();
          }}
        >
          {isTrial ? 'Convert to Paid' : 'Confirm Renewal'}
        </button>
      </div>
    </dialog>
  );
}
