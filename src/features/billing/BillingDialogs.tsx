import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import type { InvoiceCycle, InvoiceItem, InvoicePlan, InvoiceStatus } from './billing.types';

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
  onMarkPaid,
  onDownload,
}: {
  invoice: InvoiceItem;
  close: () => void;
  onMarkPaid: (id: string) => void;
  onDownload: (invoice: InvoiceItem) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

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
      </dl>

      <div className="bi-dialog-foot">
        <button type="button" onClick={() => onDownload(invoice)}>
          Download CSV
        </button>
        {invoice.status !== 'Paid' && (
          <button
            type="button"
            onClick={() => {
              onMarkPaid(invoice.id);
              close();
            }}
          >
            Mark as Paid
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

  const [tenantId, setTenantId] = useState(accounts[0]?.id ?? '');
  const [plan, setPlan] = useState<InvoicePlan>('Basic');
  const [cycle, setCycle] = useState<InvoiceCycle>('Monthly');
  const [status, setStatus] = useState<InvoiceStatus>('Unpaid');

  const selectedAccount = accounts.find((a) => a.id === tenantId) ?? accounts[0];
  const baseAmount = cycle === 'Yearly' ? planPricing[plan].yearly : planPricing[plan].monthly;
  const gstAmount = Number((baseAmount * 0.18).toFixed(2));
  const totalAmount = Number((baseAmount + gstAmount).toFixed(2));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccount) return;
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

      <form className="bi-gen-form" onSubmit={handleSubmit}>
        <label>
          <span>Tenant account</span>
          <select value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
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
          <button type="submit" className="bi-btn-primary">
            Create Invoice
          </button>
        </div>
      </form>
    </dialog>
  );
}
