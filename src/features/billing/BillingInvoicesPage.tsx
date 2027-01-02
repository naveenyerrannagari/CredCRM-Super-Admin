import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { env } from '../../config/env';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { GenerateInvoiceDialog, InvoicePreviewDialog, SendInvoiceDialog } from './BillingDialogs';
import type { InvoiceItem } from './billing.types';
import { useBilling } from './useBilling';
import './billing.css';

const pageSize = 10;
type RangePreset = 'all' | 'thisMonth' | 'lastMonth' | 'custom';

interface Filters {
  query: string;
  plan: string;
  status: string;
  cycle: string;
}

const emptyFilters: Filters = { query: '', plan: '', status: '', cycle: '' };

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

function matchesRange(isoDate: string, range: RangePreset, from: string, to: string) {
  if (range === 'all') return true;
  if (range === 'thisMonth') return isoDate >= '2026-12-01' && isoDate <= '2026-12-31';
  if (range === 'lastMonth') return isoDate >= '2026-11-01' && isoDate <= '2026-11-30';
  if (from && isoDate < from) return false;
  if (to && isoDate > to) return false;
  return true;
}

function getRangeLabel(range: RangePreset, from: string, to: string) {
  if (range === 'all') return 'All dates';
  if (range === 'thisMonth') return '01 Dec 2026 – 31 Dec 2026';
  if (range === 'lastMonth') return '01 Nov 2026 – 30 Nov 2026';
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`;
  if (from) return `From ${formatDate(from)}`;
  if (to) return `Until ${formatDate(to)}`;
  return 'Select custom dates';
}

function exportInvoicesCsv(rows: InvoiceItem[], filename = 'billing-invoices.csv') {
  downloadCsv(
    [
      [
        'Invoice Number',
        'Business',
        'Account ID',
        'GSTIN',
        'Plan',
        'Cycle',
        'Base Amount',
        'GST (18%)',
        'Total Incl. GST',
        'Invoice Date',
        'Status',
      ],
      ...rows.map((r) => [
        r.invoiceNumber,
        r.businessName,
        r.accountId,
        r.gstin,
        r.plan,
        r.cycle,
        r.baseAmount.toFixed(2),
        r.gstAmount.toFixed(2),
        r.totalAmount.toFixed(2),
        r.invoiceDate,
        r.status,
      ]),
    ],
    filename,
  );
}

export default function BillingInvoicesPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch, createInvoice, updateStatus } = useBilling();

  const [range, setRange] = useState<RangePreset>('thisMonth');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceItem | null>(null);
  const [sendTarget, setSendTarget] = useState<InvoiceItem | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const rangeInvoices = data.invoices.filter((inv) =>
    matchesRange(inv.invoiceDate, range, customFrom, customTo),
  );

  // KPI metrics calculated dynamically from rangeInvoices
  const paidInvoices = rangeInvoices.filter((i) => i.status === 'Paid');
  const unpaidInvoices = rangeInvoices.filter((i) => i.status === 'Unpaid');
  const overdueInvoices = rangeInvoices.filter((i) => i.status === 'Overdue');

  const totalInvoiced = rangeInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const amountPaid = paidInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const outstanding = [...unpaidInvoices, ...overdueInvoices].reduce(
    (sum, i) => sum + i.totalAmount,
    0,
  );
  const gstCollected = paidInvoices.reduce((sum, i) => sum + i.gstAmount, 0);
  const collectedPct = totalInvoiced > 0 ? ((amountPaid / totalInvoiced) * 100).toFixed(1) : '0.0';

  const filtered = rangeInvoices.filter((inv) => {
    const haystack = [inv.invoiceNumber, inv.businessName, inv.accountId, inv.gstin]
      .join(' ')
      .toLowerCase();
    return (
      [globalSearch, applied.query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!applied.plan || inv.plan === applied.plan) &&
      (!applied.status || inv.status === applied.status) &&
      (!applied.cycle || inv.cycle === applied.cycle)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);
  const chosenInvoices = filtered.filter((inv) => selectedIds.includes(inv.id));
  const allVisibleSelected =
    visible.length > 0 && visible.every((inv) => selectedIds.includes(inv.id));

  function toggleAllVisible() {
    const ids = visible.map((inv) => inv.id);
    setSelectedIds((prev) =>
      allVisibleSelected ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])],
    );
  }

  const pageSubtotal = visible.reduce((sum, i) => sum + i.totalAmount, 0);
  const filteredTotal = filtered.reduce((sum, i) => sum + i.totalAmount, 0);

  const nextSeq =
    Math.max(
      62,
      ...data.invoices.map((i) => {
        const last = Number(i.invoiceNumber.split('-').pop());
        return Number.isFinite(last) ? last : 0;
      }),
    ) + 1;

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setApplied(next);
    setPage(1);
    setSelectedIds([]);
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    setApplied(draft);
    setPage(1);
    setSelectedIds([]);
  }

  function resetFilters() {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
    setPage(1);
    setSelectedIds([]);
  }

  return (
    <div className="bi">
      {notice && (
        <div className="bi-notice" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <PageHeader
        title="Billing & Invoices"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Billing & Invoices' }]}
        actions={
          <div className="bi-header-actions">
            <button type="button" className="bi-btn-primary" onClick={() => setShowGenerate(true)}>
              <Icon name="plus" size={15} />
              Generate Invoice
            </button>
            <button
              type="button"
              onClick={() => exportInvoicesCsv(chosenInvoices.length ? chosenInvoices : filtered)}
            >
              <Icon name="download" size={15} />
              Export CSV{chosenInvoices.length ? ` (${chosenInvoices.length})` : ''}
            </button>
          </div>
        }
      />

      {/* Date Range Strip */}
      <div className="bi-range-bar">
        <div className="bi-range-buttons" role="group" aria-label="Invoice date range">
          {(
            [
              ['all', 'All'],
              ['thisMonth', 'This month'],
              ['lastMonth', 'Last month'],
              ['custom', 'Custom range'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={range === id}
              onClick={() => {
                setRange(id);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="bi-range-label">
          <Icon name="calendar" size={15} />
          {getRangeLabel(range, customFrom, customTo)}
        </span>

        {range === 'custom' && (
          <div className="bi-custom-dates">
            <input
              type="date"
              aria-label="From date"
              value={customFrom}
              onChange={(e) => {
                setCustomFrom(e.target.value);
                setPage(1);
              }}
            />
            <span>to</span>
            <input
              type="date"
              aria-label="To date"
              value={customTo}
              onChange={(e) => {
                setCustomTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
        )}

        <small className="bi-as-of">As of {data.asOfDate}</small>
      </div>

      {/* Tab strip */}
      <div className="bi-tabs-row">
        <button type="button" className="bi-tab-active">
          All invoices ({rangeInvoices.length})
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="bi-kpis" aria-label="Billing summary metrics">
        <article className="bi-card bi-kpi">
          <div className="bi-kpi-top">
            <span>Total invoiced</span>
            <i className="bi-kpi-icon blue">
              <Icon name="bill" size={16} />
            </i>
          </div>
          <strong>{formatInr(totalInvoiced)}</strong>
          <small className="bi-blue-text">{rangeInvoices.length} invoices in range</small>
        </article>

        <article className="bi-card bi-kpi">
          <div className="bi-kpi-top">
            <span>Amount paid</span>
            <i className="bi-kpi-icon green">
              <Icon name="active" size={16} />
            </i>
          </div>
          <strong>{formatInr(amountPaid)}</strong>
          <small className="bi-green-text">
            {paidInvoices.length} paid · {collectedPct}% collected
          </small>
        </article>

        <article className="bi-card bi-kpi">
          <div className="bi-kpi-top">
            <span>Outstanding</span>
            <i className="bi-kpi-icon amber">
              <Icon name="history" size={16} />
            </i>
          </div>
          <strong>{formatInr(outstanding)}</strong>
          <small className="bi-amber-text">
            {unpaidInvoices.length} unpaid · {overdueInvoices.length} overdue
          </small>
        </article>

        <article className="bi-card bi-kpi">
          <div className="bi-kpi-top">
            <span>GST collected</span>
            <i className="bi-kpi-icon purple">₹</i>
          </div>
          <strong>{formatInr(gstCollected)}</strong>
          <small className="bi-purple-text">18% on paid base prices</small>
        </article>
      </div>

      {/* Filter Card + Invoices Table */}
      <section className="bi-card bi-main-card">
        <form className="bi-filters" onSubmit={applyFilters}>
          <label className="bi-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              aria-label="Business, invoice number or GSTIN"
              placeholder="Business, invoice number or GSTIN"
              value={draft.query}
              onChange={(e) => updateFilter('query', e.target.value)}
            />
          </label>
          <select
            aria-label="All plans"
            value={draft.plan}
            onChange={(e) => updateFilter('plan', e.target.value)}
          >
            <option value="">All plans</option>
            <option value="Basic">Basic</option>
            <option value="Premium">Premium</option>
            <option value="Professional">Professional</option>
          </select>
          <select
            aria-label="All statuses"
            value={draft.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Overdue">Overdue</option>
          </select>
          <select
            aria-label="Billing cycle"
            value={draft.cycle}
            onChange={(e) => updateFilter('cycle', e.target.value)}
          >
            <option value="">Billing cycle</option>
            <option value="Monthly">Monthly</option>
            <option value="Yearly">Yearly</option>
          </select>
          <button type="submit" className="bi-btn-primary">
            Apply filters
          </button>
          <button type="button" onClick={resetFilters}>
            Reset
          </button>
          <small className="bi-result-count">{filtered.length} results</small>
        </form>

        {visible.length ? (
          <div className="bi-table-wrap">
            <table aria-label="Invoices">
              <thead>
                <tr>
                  <th className="bi-check-col">
                    <input
                      type="checkbox"
                      aria-label="Select all visible invoices"
                      checked={allVisibleSelected}
                      ref={(el) => {
                        if (el) {
                          const some = visible.some((inv) => selectedIds.includes(inv.id));
                          el.indeterminate = some && !allVisibleSelected;
                        }
                      }}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th>Invoice number</th>
                  <th>Business / Account ID</th>
                  <th>GSTIN</th>
                  <th>Plan / Cycle</th>
                  <th>Incl. GST</th>
                  <th>Invoice date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((inv) => (
                  <tr key={inv.id} aria-selected={selectedIds.includes(inv.id)}>
                    <td className="bi-check-col">
                      <input
                        type="checkbox"
                        aria-label={`Select ${inv.invoiceNumber}`}
                        checked={selectedIds.includes(inv.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(inv.id)
                              ? prev.filter((id) => id !== inv.id)
                              : [...prev, inv.id],
                          )
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="bi-inv-link"
                        onClick={() => setPreviewInvoice(inv)}
                      >
                        {inv.invoiceNumber}
                      </button>
                    </td>
                    <td>
                      <Link
                        className="bi-business-link"
                        to={tenantProfilePath(inv.tenantId)}
                        state={{ from: { to: paths.billing, label: 'Billing & Invoices' } }}
                      >
                        <strong>{inv.businessName}</strong>
                        <small>{inv.accountId}</small>
                      </Link>
                    </td>
                    <td className="bi-muted">{inv.gstin}</td>
                    <td>
                      <strong>{inv.plan}</strong>
                      <small>{inv.cycle}</small>
                    </td>
                    <td>
                      <strong>{formatInr(inv.totalAmount)}</strong>
                    </td>
                    <td>{formatDate(inv.invoiceDate)}</td>
                    <td>
                      <span className={`bi-pill ${inv.status.toLowerCase()}`}>{inv.status}</span>
                    </td>
                    <td>
                      <div className="bi-row-actions">
                        <button
                          type="button"
                          className="bi-icon-action"
                          aria-label={`View ${inv.invoiceNumber}`}
                          title="View invoice"
                          onClick={() => setPreviewInvoice(inv)}
                        >
                          <Icon name="eye" size={16} />
                        </button>
                        <button
                          type="button"
                          className="bi-icon-action"
                          aria-label={`Download ${inv.invoiceNumber}`}
                          title="Download CSV"
                          onClick={() =>
                            exportInvoicesCsv([inv], `${inv.invoiceNumber.toLowerCase()}.csv`)
                          }
                        >
                          <Icon name="download" size={15} />
                        </button>
                        <button
                          type="button"
                          className="bi-send-btn"
                          onClick={() => setSendTarget(inv)}
                        >
                          <Icon name="send" size={14} />
                          Send
                        </button>
                        <button
                          type="button"
                          className="bi-icon-action muted"
                          aria-label={`More actions for ${inv.invoiceNumber}`}
                          onClick={() => setPreviewInvoice(inv)}
                        >
                          <Icon name="more" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="bi-empty">No invoices match your date range or filters.</p>
        )}

        {/* Subtotal bar */}
        {visible.length > 0 && (
          <div className="bi-subtotal">
            <span>Page subtotal</span>
            <strong>{formatInr(pageSubtotal)}</strong>
            <span className="bi-filtered-total">Filtered total {formatInr(filteredTotal)}</span>
          </div>
        )}

        {/* Pagination */}
        <div className="bi-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} invoices
          </span>
          <div className="bi-pages">
            <button
              type="button"
              aria-label="First page"
              disabled={currentPage === 1}
              onClick={() => setPage(1)}
            >
              «
            </button>
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                aria-current={n === currentPage ? 'page' : undefined}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
            <button
              type="button"
              aria-label="Last page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(totalPages)}
            >
              »
            </button>
          </div>
          <span>
            Page {currentPage} of {totalPages} · {pageSize} per page
          </span>
        </div>
      </section>

      {previewInvoice && (
        <InvoicePreviewDialog
          invoice={previewInvoice}
          close={() => setPreviewInvoice(null)}
          onDownload={(inv) => exportInvoicesCsv([inv], `${inv.invoiceNumber.toLowerCase()}.csv`)}
          onStatusUpdated={(updated) => {
            if (env.VITE_DATA_SOURCE !== 'api') updateStatus(updated.id, updated.status);
            setNotice(`Invoice ${updated.invoiceNumber} marked as ${updated.status}.`);
          }}
        />
      )}

      {sendTarget && (
        <SendInvoiceDialog
          invoice={sendTarget}
          close={() => setSendTarget(null)}
          onSend={(channel) =>
            setNotice(
              `Invoice ${sendTarget.invoiceNumber} sent via ${channel} to ${sendTarget.businessName}.`,
            )
          }
        />
      )}

      {showGenerate && (
        <GenerateInvoiceDialog
          nextSeq={nextSeq}
          close={() => setShowGenerate(false)}
          onCreate={(inv) => {
            if (env.VITE_DATA_SOURCE !== 'api') createInvoice(inv);
            setNotice(`Invoice ${inv.invoiceNumber} created for ${inv.businessName}.`);
          }}
        />
      )}
    </div>
  );
}
