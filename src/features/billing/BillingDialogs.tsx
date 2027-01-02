import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { env } from '../../config/env';
import { RequestError } from '../../shared/api/errors';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import type { InvoiceCycle, InvoiceItem, InvoicePlan, InvoiceStatus } from './billing.types';
import { useCreateInvoice, useUpdateInvoiceStatus } from './useBilling';

const planPricing: Record<InvoicePlan, { monthly: number; yearly: number }> = {
  Basic: { monthly: 499, yearly: 4990 },
  Premium: { monthly: 999, yearly: 9990 },
  Professional: { monthly: 1499, yearly: 14990 },
};

const formatInr = (value: number) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function useSafeModal(ref: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, [ref]);
}

export function InvoicePreviewDialog({
  invoice,
  close,
  onStatusUpdated,
  onDownload,
}: {
  invoice: InvoiceItem;
  close: () => void;
  onStatusUpdated: (updated: InvoiceItem) => void;
  onDownload: (invoice: InvoiceItem) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);
  const statusMutation = useUpdateInvoiceStatus();
  const [nextStatus, setNextStatus] = useState<InvoiceStatus>(invoice.status);
  const [errorMsg, setErrorMsg] = useState('');

  async function applyStatus(targetStatus: InvoiceStatus) {
    if (statusMutation.isPending) return;
    setErrorMsg('');
    if (env.VITE_DATA_SOURCE === 'api') {
      try {
        const updated = await statusMutation.mutateAsync({ id: invoice.id, status: targetStatus });
        onStatusUpdated(updated);
        close();
      } catch (err) {
        setErrorMsg(
          err instanceof RequestError
            ? err.message
            : 'Unable to update invoice status. Please try again.',
        );
      }
      return;
    }
    onStatusUpdated({ ...invoice, status: targetStatus });
    close();
  }

  return (
    <dialog ref={ref} className="bi-dialog" onCancel={close} aria-labelledby="bi-view-title">
      <div className="bi-dialog-head">
        <div>
          <h2 id="bi-view-title">{invoice.invoiceNumber}</h2>
          <small className="bi-muted">Invoice date: {formatDate(invoice.invoiceDate)}</small>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <dl className="bi-dialog-grid">
        <div>
          <dt>Business</dt>
          <dd>{invoice.businessName}</dd>
        </div>
        <div>
          <dt>Account ID</dt>
          <dd>{invoice.accountId}</dd>
        </div>
        <div>
          <dt>GSTIN</dt>
          <dd>{invoice.gstin}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`bi-pill ${invoice.status.toLowerCase()}`}>{invoice.status}</span>
          </dd>
        </div>
        <div>
          <dt>Plan &amp; Cycle</dt>
          <dd>
            {invoice.plan} · {invoice.cycle}
          </dd>
        </div>
        <div>
          <dt>Base amount</dt>
          <dd>{formatInr(invoice.baseAmount)}</dd>
        </div>
        <div>
          <dt>GST (18%)</dt>
          <dd>{formatInr(invoice.gstAmount)}</dd>
        </div>
        <div>
          <dt>Total incl. GST</dt>
          <dd>
            <strong>{formatInr(invoice.totalAmount)}</strong>
          </dd>
        </div>
        <div>
          <dt>Update status</dt>
          <dd style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select
              aria-label="Invoice status"
              value={nextStatus}
              disabled={statusMutation.isPending}
              onChange={(e) => setNextStatus(e.target.value as InvoiceStatus)}
            >
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Overdue">Overdue</option>
            </select>
            <button
              type="button"
              disabled={statusMutation.isPending || nextStatus === invoice.status}
              onClick={() => void applyStatus(nextStatus)}
            >
              {statusMutation.isPending ? 'Saving…' : 'Update'}
            </button>
          </dd>
        </div>
      </dl>

      {errorMsg && (
        <p role="alert" style={{ color: '#b42318', margin: '10px 0 0', fontSize: '13px' }}>
          {errorMsg}
        </p>
      )}

      <div className="bi-dialog-foot">
        <button type="button" onClick={() => onDownload(invoice)}>
          Download CSV
        </button>
        {invoice.status !== 'Paid' && (
          <button
            type="button"
            disabled={statusMutation.isPending}
            onClick={() => void applyStatus('Paid')}
          >
            {statusMutation.isPending ? 'Updating…' : 'Mark as Paid'}
          </button>
        )}
        <Link
          className="bi-btn-primary bi-link-btn"
          to={tenantProfilePath(invoice.tenantId)}
          state={{ from: { to: paths.billing, label: 'Billing & Invoices' } }}
        >
          View Tenant Profile
        </Link>
      </div>
    </dialog>
  );
}

export type InvoiceChannel = 'WhatsApp' | 'Email' | 'SMS';

export function SendInvoiceDialog({
  invoice,
  close,
  onSend,
}: {
  invoice: InvoiceItem;
  close: () => void;
  onSend: (channel: InvoiceChannel) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);
  const [channel, setChannel] = useState<InvoiceChannel>('WhatsApp');

  return (
    <dialog ref={ref} className="bi-dialog" onCancel={close} aria-labelledby="bi-send-title">
      <div className="bi-dialog-head">
        <h2 id="bi-send-title">Send invoice · {invoice.businessName}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <p className="bi-send-desc">
        Choose the notification channel to send invoice {invoice.invoiceNumber}.
      </p>
      <div className="bi-channels" role="group" aria-label="Notification channel">
        {(['WhatsApp', 'Email', 'SMS'] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={channel === item ? 'bi-btn-primary' : undefined}
            aria-pressed={channel === item}
            onClick={() => setChannel(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="bi-dialog-foot">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="bi-btn-primary"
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

export function GenerateInvoiceDialog({
  nextSeq,
  close,
  onCreate,
}: {
  nextSeq: number;
  close: () => void;
  onCreate: (invoice: InvoiceItem) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);
  const { data: accounts } = useTenantAccounts();
  const createMutation = useCreateInvoice();

  const [tenantId, setTenantId] = useState(accounts[0]?.id ?? '');
  const [plan, setPlan] = useState<InvoicePlan>('Basic');
  const [cycle, setCycle] = useState<InvoiceCycle>('Monthly');
  const [status, setStatus] = useState<InvoiceStatus>('Unpaid');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedAccount = accounts.find((a) => a.id === tenantId) ?? accounts[0];
  const baseAmount = cycle === 'Yearly' ? planPricing[plan].yearly : planPricing[plan].monthly;
  const gstAmount = Number((baseAmount * 0.18).toFixed(2));
  const totalAmount = Number((baseAmount + gstAmount).toFixed(2));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (createMutation.isPending) return;
    if (!selectedAccount) {
      setErrorMsg('Please select a tenant account.');
      return;
    }
    setErrorMsg('');
    if (env.VITE_DATA_SOURCE === 'api') {
      try {
        const created = await createMutation.mutateAsync({
          tenantId: selectedAccount.id,
          plan,
          cycle,
          status,
        });
        onCreate(created);
        close();
      } catch (err) {
        setErrorMsg(
          err instanceof RequestError
            ? err.message
            : 'Unable to generate invoice. Please try again.',
        );
      }
      return;
    }
    const invoiceNumber = `CRD-2026-27-${nextSeq}`;
    onCreate({
      id: `INV-${1000 + nextSeq}`,
      invoiceNumber,
      tenantId: selectedAccount.id,
      businessName: selectedAccount.name,
      accountId: `#207${selectedAccount.id.slice(-4)}`,
      gstin: '27••••••••••1Z5',
      plan,
      cycle,
      baseAmount,
      gstAmount,
      totalAmount,
      invoiceDate: '2026-12-25',
      status,
    });
    close();
  }

  return (
    <dialog ref={ref} className="bi-dialog" onCancel={close} aria-labelledby="bi-gen-title">
      <div className="bi-dialog-head">
        <h2 id="bi-gen-title">Generate Invoice</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <form className="bi-gen-form" onSubmit={(e) => void handleSubmit(e)}>
        {errorMsg && (
          <p role="alert" style={{ color: '#b42318', margin: 0, fontSize: '13px' }}>
            {errorMsg}
          </p>
        )}
        <label>
          <span>Tenant account</span>
          <select
            value={selectedAccount?.id ?? ''}
            onChange={(e) => setTenantId(e.target.value)}
            required
          >
            {!accounts.length && <option value="">No tenants available</option>}
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.id})
              </option>
            ))}
          </select>
        </label>

        <div className="bi-gen-grid">
          <label>
            <span>Plan</span>
            <select value={plan} onChange={(e) => setPlan(e.target.value as InvoicePlan)}>
              <option value="Basic">Basic</option>
              <option value="Premium">Premium</option>
              <option value="Professional">Professional</option>
            </select>
          </label>
          <label>
            <span>Billing cycle</span>
            <select value={cycle} onChange={(e) => setCycle(e.target.value as InvoiceCycle)}>
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
            </select>
          </label>
        </div>

        <label>
          <span>Initial status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)}>
            <option value="Unpaid">Unpaid</option>
            <option value="Paid">Paid</option>
            <option value="Overdue">Overdue</option>
          </select>
        </label>

        <div className="bi-summary-box">
          <div>
            <span>Base ({plan})</span>
            <span>{formatInr(baseAmount)}</span>
          </div>
          <div>
            <span>GST (18%)</span>
            <span>{formatInr(gstAmount)}</span>
          </div>
          <div className="bi-summary-total">
            <strong>Total incl. GST</strong>
            <strong>{formatInr(totalAmount)}</strong>
          </div>
        </div>

        <div className="bi-dialog-foot">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="bi-btn-primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating…' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
