import { useState } from 'react';
import { Link } from 'react-router-dom';
import { tenantProfilePath } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { subscriptionOwners } from './subscriptions.mock';
import type { WalletTxItem } from './subscriptions.types';
import { WalletTransactionDialog } from './WalletTransactionDialog';

const pageSize = 10;

interface WalletFilters {
  query: string;
  type: '' | 'Recharge' | 'Debit';
  method: string;
  status: string;
  amountRange: '' | 'under500' | '500to2500' | 'above2500';
  owner: string;
}

const emptyWalletFilters: WalletFilters = {
  query: '',
  type: '',
  method: '',
  status: '',
  amountRange: '',
  owner: '',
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

export function WalletTransactionsPanel({
  rows,
  globalSearch,
  page,
  setPage,
  selectedIds,
  onSelectionChange,
  onFilteredChange,
}: {
  rows: WalletTxItem[];
  globalSearch: string;
  page: number;
  setPage: (n: number) => void;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onFilteredChange?: (rows: WalletTxItem[]) => void;
}) {
  const [draft, setDraft] = useState<WalletFilters>(emptyWalletFilters);
  const [applied, setApplied] = useState<WalletFilters>(emptyWalletFilters);
  const [dialog, setDialog] = useState<{ item: WalletTxItem; mode: 'details' | 'receipt' } | null>(
    null,
  );

  // Compute KPI metrics from the current date-range dataset
  const successfulCredits = rows.filter((r) => r.type === 'Recharge' && r.status === 'Success');
  const successfulDebits = rows.filter((r) => r.type === 'Debit' && r.status === 'Success');
  const totalCredits = successfulCredits.reduce((sum, r) => sum + r.amount, 0);
  const totalDeductions = successfulDebits.reduce((sum, r) => sum + r.amount, 0);
  const netMovement = totalCredits - totalDeductions;

  const gatewayTotals = successfulCredits.reduce<Record<string, number>>((acc, r) => {
    acc[r.method] = (acc[r.method] ?? 0) + r.amount;
    return acc;
  }, {});
  const topGatewayEntry = Object.entries(gatewayTotals).sort((a, b) => b[1] - a[1])[0];
  const topGateway = topGatewayEntry?.[0] ?? '—';
  const topGatewayShare =
    topGatewayEntry && totalCredits > 0 ? Math.round((topGatewayEntry[1] / totalCredits) * 100) : 0;

  const methods = [...new Set(rows.map((r) => r.method))];

  function filterRows(criteria: WalletFilters) {
    return rows.filter((tx) => {
      const haystack = [
        tx.id,
        tx.businessName,
        tx.referenceId,
        tx.purpose,
        tx.description,
        tx.method,
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch = [globalSearch, criteria.query].every((term) =>
        haystack.includes(term.trim().toLowerCase()),
      );
      const matchesAmount =
        !criteria.amountRange ||
        (criteria.amountRange === 'under500' && tx.amount < 500) ||
        (criteria.amountRange === '500to2500' && tx.amount >= 500 && tx.amount <= 2500) ||
        (criteria.amountRange === 'above2500' && tx.amount > 2500);
      return (
        matchesSearch &&
        (!criteria.type || tx.type === criteria.type) &&
        (!criteria.method || tx.method === criteria.method) &&
        (!criteria.status || tx.status === criteria.status) &&
        (!criteria.owner || tx.owner === criteria.owner) &&
        matchesAmount
      );
    });
  }

  const filtered = filterRows(applied);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  const creditedOnPage = visible
    .filter((r) => r.type === 'Recharge' && r.status === 'Success')
    .reduce((sum, r) => sum + r.amount, 0);

  const allVisibleSelected =
    visible.length > 0 && visible.every((tx) => selectedIds.includes(tx.id));

  function toggleAllVisible() {
    const ids = visible.map((tx) => tx.id);
    onSelectionChange(
      allVisibleSelected
        ? selectedIds.filter((id) => !ids.includes(id))
        : [...new Set([...selectedIds, ...ids])],
    );
  }

  function updateFilter<K extends keyof WalletFilters>(key: K, value: WalletFilters[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setApplied(next);
    setPage(1);
    onSelectionChange([]);
    onFilteredChange?.(filterRows(next));
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    setApplied(draft);
    setPage(1);
    onSelectionChange([]);
    onFilteredChange?.(filterRows(draft));
  }

  function resetFilters() {
    setDraft(emptyWalletFilters);
    setApplied(emptyWalletFilters);
    setPage(1);
    onSelectionChange([]);
  }

  return (
    <>
      {/* 4 KPI Summary Cards */}
      <div className="wt-kpis" aria-label="Wallet summary metrics">
        <article className="sub-card wt-kpi">
          <div className="wt-kpi-top">
            <span>Total credits</span>
            <i className="wt-kpi-icon green">₹</i>
          </div>
          <strong>{formatInr(totalCredits)}</strong>
          <small className="wt-kpi-positive">{successfulCredits.length} successful recharges</small>
        </article>

        <article className="sub-card wt-kpi">
          <div className="wt-kpi-top">
            <span>Total deductions</span>
            <i className="wt-kpi-icon amber">
              <Icon name="bill" size={16} />
            </i>
          </div>
          <strong>{formatInr(totalDeductions)}</strong>
          <small>API and credit bureau charges</small>
        </article>

        <article className="sub-card wt-kpi">
          <div className="wt-kpi-top">
            <span>Net wallet movement</span>
            <i className="wt-kpi-icon blue">
              <Icon name="card" size={16} />
            </i>
          </div>
          <strong>{formatInr(netMovement)}</strong>
          <small>Credits less deductions</small>
        </article>

        <article className="sub-card wt-kpi">
          <div className="wt-kpi-top">
            <span>Top funding gateway</span>
            <i className="wt-kpi-icon purple">
              <Icon name="layers" size={16} />
            </i>
          </div>
          <strong>{topGateway}</strong>
          <small>{topGatewayShare}% of credited funds</small>
        </article>
      </div>

      {/* Filter Bar */}
      <form className="sub-card wt-filters" onSubmit={applyFilters}>
        <label className="sub-search-field">
          <Icon name="search" size={15} />
          <input
            type="search"
            aria-label="Search tenant, ID or remark"
            placeholder="Search tenant, ID or remark..."
            value={draft.query}
            onChange={(e) => updateFilter('query', e.target.value)}
          />
        </label>

        <label className="wt-filter-field">
          <span>Type</span>
          <select
            aria-label="Transaction type"
            value={draft.type}
            onChange={(e) => updateFilter('type', e.target.value as WalletFilters['type'])}
          >
            <option value="">All</option>
            <option value="Recharge">Amount added</option>
            <option value="Debit">Deduction</option>
          </select>
        </label>

        <label className="wt-filter-field">
          <span>Gateway / method</span>
          <select
            aria-label="Gateway or method"
            value={draft.method}
            onChange={(e) => updateFilter('method', e.target.value)}
          >
            <option value="">All</option>
            {methods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="wt-filter-field">
          <span>Status</span>
          <select
            aria-label="Transaction status"
            value={draft.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
            <option value="Pending">Pending</option>
          </select>
        </label>

        <label className="wt-filter-field">
          <span>Amount range</span>
          <select
            aria-label="Amount range"
            value={draft.amountRange}
            onChange={(e) =>
              updateFilter('amountRange', e.target.value as WalletFilters['amountRange'])
            }
          >
            <option value="">All</option>
            <option value="under500">Under ₹500</option>
            <option value="500to2500">₹500 – ₹2,500</option>
            <option value="above2500">Above ₹2,500</option>
          </select>
        </label>

        <label className="wt-filter-field">
          <span>Assigned to</span>
          <select
            aria-label="Wallet assigned to"
            value={draft.owner}
            onChange={(e) => updateFilter('owner', e.target.value)}
          >
            <option value="">All</option>
            {subscriptionOwners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="sub-btn-primary">
          Apply filters
        </button>
        <button type="button" onClick={resetFilters}>
          Reset
        </button>
      </form>

      {/* Transactions Table */}
      <section className="sub-card sub-table-card">
        {visible.length ? (
          <div className="sub-table-wrap">
            <table aria-label="Wallet transactions">
              <thead>
                <tr>
                  <th className="sub-check-col">
                    <input
                      type="checkbox"
                      aria-label="Select all visible wallet transactions"
                      checked={allVisibleSelected}
                      ref={(el) => {
                        if (el) {
                          const some = visible.some((tx) => selectedIds.includes(tx.id));
                          el.indeterminate = some && !allVisibleSelected;
                        }
                      }}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th>Txn ID</th>
                  <th>Tenant name / ID</th>
                  <th>Amount (INR)</th>
                  <th>Gateway</th>
                  <th>Date &amp; time</th>
                  <th>Purpose</th>
                  <th>Performed by</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((tx) => (
                  <tr key={tx.id} aria-selected={selectedIds.includes(tx.id)}>
                    <td className="sub-check-col">
                      <input
                        type="checkbox"
                        aria-label={`Select ${tx.id}`}
                        checked={selectedIds.includes(tx.id)}
                        onChange={() =>
                          onSelectionChange(
                            selectedIds.includes(tx.id)
                              ? selectedIds.filter((id) => id !== tx.id)
                              : [...selectedIds, tx.id],
                          )
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="wt-id-link"
                        onClick={() => setDialog({ item: tx, mode: 'details' })}
                      >
                        #{tx.id}
                      </button>
                    </td>
                    <td>
                      <Link
                        className="sub-business-link"
                        to={tenantProfilePath(tx.tenantId)}
                        state={{ from: { to: '/subscriptions', label: 'Subscriptions' } }}
                      >
                        <strong>{tx.businessName}</strong>
                        <small>{tx.referenceId}</small>
                      </Link>
                    </td>
                    <td
                      className={
                        tx.status === 'Failed'
                          ? 'wt-failed-amt'
                          : tx.type === 'Recharge'
                            ? 'sub-positive'
                            : 'sub-negative'
                      }
                    >
                      {tx.status === 'Failed'
                        ? formatInr(tx.amount)
                        : `${tx.type === 'Recharge' ? '+' : '-'}${formatInr(tx.amount)}`}
                    </td>
                    <td>{tx.method}</td>
                    <td>
                      {formatDate(tx.date)}
                      <small>{tx.time}</small>
                    </td>
                    <td>{tx.purpose}</td>
                    <td>
                      {tx.performedByRole}
                      <small>{tx.performedByName}</small>
                    </td>
                    <td>
                      <span className={`sub-pill ${tx.status.toLowerCase()}`}>{tx.status}</span>
                    </td>
                    <td>
                      <div className="sub-row-actions">
                        {tx.status === 'Success' && (
                          <button
                            type="button"
                            onClick={() => setDialog({ item: tx, mode: 'receipt' })}
                          >
                            Receipt
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDialog({ item: tx, mode: 'details' })}
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="sub-empty">No wallet transactions match the selected filters.</p>
        )}

        <div className="sub-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} transactions
          </span>
          <div className="sub-pages">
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
          <span className="sub-positive">Credited on this page +{formatInr(creditedOnPage)}</span>
        </div>
      </section>

      {dialog && (
        <WalletTransactionDialog
          item={dialog.item}
          mode={dialog.mode}
          close={() => setDialog(null)}
        />
      )}
    </>
  );
}
