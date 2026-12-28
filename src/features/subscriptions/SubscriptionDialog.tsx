import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import type { SubscriptionItem } from './subscriptions.types';

const formatInr = (value: number) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: value === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

const formatDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export function SubscriptionDialog({
  item,
  mode,
  close,
  exportRow,
}: {
  item: SubscriptionItem;
  mode: 'details' | 'more';
  close: () => void;
  exportRow: (row: SubscriptionItem) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="sub-dialog" onCancel={close} aria-labelledby="sub-dialog-title">
      <div className="sub-dialog-head">
        <h2 id="sub-dialog-title">
          {mode === 'details' ? 'Subscription details' : item.businessName}
        </h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      {mode === 'more' ? (
        <div className="sub-dialog-actions">
          <Link
            className="sub-btn-primary sub-link-btn"
            to={tenantProfilePath(item.tenantId)}
            state={{ from: { to: paths.subscriptions, label: 'Subscriptions' } }}
          >
            Open tenant profile
          </Link>
          <button
            type="button"
            onClick={() => {
              exportRow(item);
              close();
            }}
          >
            Export row CSV
          </button>
        </div>
      ) : (
        <>
          <dl className="sub-dialog-grid">
            <div>
              <dt>Business</dt>
              <dd>{item.businessName}</dd>
            </div>
            <div>
              <dt>Reference ID</dt>
              <dd>{item.referenceId}</dd>
            </div>
            <div>
              <dt>Plan &amp; Cycle</dt>
              <dd>
                {item.plan} · {item.cycle}
              </dd>
            </div>
            <div>
              <dt>Status &amp; Kind</dt>
              <dd>
                {item.status} · {item.kind}
              </dd>
            </div>
            <div>
              <dt>Incl. GST</dt>
              <dd>{formatInr(item.inclGst)}</dd>
            </div>
            <div>
              <dt>Credit</dt>
              <dd>{item.credit < 0 ? `-${formatInr(Math.abs(item.credit))}` : '—'}</dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd>{formatInr(item.paid)}</dd>
            </div>
            <div>
              <dt>Gateway / Plan ID</dt>
              <dd>
                {item.gateway} · {item.gatewayPlanId}
              </dd>
            </div>
            <div>
              <dt>Start date</dt>
              <dd>{formatDate(item.startDate)}</dd>
            </div>
            <div>
              <dt>End date</dt>
              <dd>{formatDate(item.endDate)}</dd>
            </div>
            <div>
              <dt>Assigned to</dt>
              <dd>{item.owner}</dd>
            </div>
          </dl>
          <div className="sub-dialog-foot">
            <button type="button" onClick={() => exportRow(item)}>
              Export CSV
            </button>
            <Link
              className="sub-btn-primary sub-link-btn"
              to={tenantProfilePath(item.tenantId)}
              state={{ from: { to: paths.subscriptions, label: 'Subscriptions' } }}
            >
              View Tenant Profile
            </Link>
          </div>
        </>
      )}
    </dialog>
  );
}
