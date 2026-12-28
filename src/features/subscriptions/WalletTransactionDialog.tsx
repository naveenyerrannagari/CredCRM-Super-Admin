import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { downloadCsv } from '../../shared/downloadCsv';
import type { WalletTxItem } from './subscriptions.types';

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

export function WalletTransactionDialog({
  item,
  mode,
  close,
}: {
  item: WalletTxItem;
  mode: 'details' | 'receipt';
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function downloadReceipt() {
    downloadCsv(
      [
        [
          'Transaction ID',
          'Business',
          'Reference ID',
          'Date',
          'Time',
          'Type',
          'Purpose',
          'Description',
          'Gateway / Method',
          'Amount (INR)',
          'Balance After',
          'Performed By',
          'Status',
        ],
        [
          item.id,
          item.businessName,
          item.referenceId,
          item.date,
          item.time,
          item.type,
          item.purpose,
          item.description,
          item.method,
          item.amount.toFixed(2),
          item.balanceAfter.toFixed(2),
          `${item.performedByRole} (${item.performedByName})`,
          item.status,
        ],
      ],
      `${item.id.toLowerCase()}-receipt.csv`,
    );
  }

  return (
    <dialog ref={ref} className="sub-dialog" onCancel={close} aria-labelledby="wtx-dialog-title">
      <div className="sub-dialog-head">
        <h2 id="wtx-dialog-title">
          {mode === 'receipt' ? `Receipt · #${item.id}` : `Transaction · #${item.id}`}
        </h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <dl className="sub-dialog-grid">
        <div>
          <dt>Tenant</dt>
          <dd>
            {item.businessName} ({item.referenceId})
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`sub-pill ${item.status.toLowerCase()}`}>{item.status}</span>
          </dd>
        </div>
        <div>
          <dt>Amount (INR)</dt>
          <dd>
            {item.type === 'Recharge' ? '+' : '-'}
            {formatInr(item.amount)}
          </dd>
        </div>
        <div>
          <dt>Balance after</dt>
          <dd>{formatInr(item.balanceAfter)}</dd>
        </div>
        <div>
          <dt>Gateway / Method</dt>
          <dd>{item.method}</dd>
        </div>
        <div>
          <dt>Date &amp; time</dt>
          <dd>
            {formatDate(item.date)} · {item.time}
          </dd>
        </div>
        <div>
          <dt>Purpose</dt>
          <dd>{item.purpose}</dd>
        </div>
        <div>
          <dt>Performed by</dt>
          <dd>
            {item.performedByRole} ({item.performedByName})
          </dd>
        </div>
        <div className="sub-dialog-wide">
          <dt>Description</dt>
          <dd>{item.description}</dd>
        </div>
      </dl>

      <div className="sub-dialog-foot">
        {item.status === 'Success' && (
          <button type="button" onClick={downloadReceipt}>
            Download receipt
          </button>
        )}
        <Link
          className="sub-btn-primary sub-link-btn"
          to={tenantProfilePath(item.tenantId)}
          state={{ from: { to: paths.subscriptions, label: 'Subscriptions' } }}
        >
          View Tenant Profile
        </Link>
      </div>
    </dialog>
  );
}
