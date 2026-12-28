import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { SubscriptionDialog } from './SubscriptionDialog';
import { WalletTransactionsPanel } from './WalletTransactionsPanel';
import {
  subscriptionCycles,
  subscriptionGateways,
  subscriptionOwners,
  subscriptionPlans,
  subscriptionStatuses,
} from './subscriptions.mock';
import type { SubscriptionItem, WalletTxItem } from './subscriptions.types';
import { useSubscriptions } from './useSubscriptions';
import './subscriptions.css';

const pageSize = 10;
type RangePreset = 'all' | 'thisMonth' | 'lastMonth' | 'custom';
type TabId = 'subscriptions' | 'wallet';

interface Filters {
  query: string;
  status: string;
  plan: string;
  gateway: string;
  owner: string;
  cycle: string;
}

const emptyFilters: Filters = {
  query: '',
  status: '',
  plan: '',
  gateway: '',
  owner: '',
  cycle: '',
};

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

const statusClass: Record<SubscriptionItem['status'], string> = {
  Active: 'active',
  'Trial active': 'trial',
  Pending: 'pending',
  Expired: 'expired',
};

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

function exportSubscriptionsCsv(rows: SubscriptionItem[]) {
  downloadCsv(
    [
      [
        'Subscription ID',
        'Business',
        'Reference ID',
        'Plan',
        'Cycle',
        'Incl. GST',
        'Credit',
        'Paid',
        'Gateway',
        'Gateway Plan ID',
        'Start Date',
        'End Date',
        'Status',
        'Kind',
        'Assigned To',
      ],
      ...rows.map((r) => [
        r.id,
        r.businessName,
        r.referenceId,
        r.plan,
        r.cycle,
        r.inclGst.toFixed(2),
        r.credit.toFixed(2),
        r.paid.toFixed(2),
        r.gateway,
        r.gatewayPlanId,
        r.startDate,
        r.endDate,
        r.status,
        r.kind,
        r.owner,
      ]),
    ],
    'subscriptions.csv',
  );
}

function exportWalletCsv(rows: WalletTxItem[]) {
  downloadCsv(
    [
      [
        'Transaction ID',
        'Business',
        'Reference ID',
        'Date',
        'Type',
        'Description',
        'Method',
        'Amount',
        'Balance After',
        'Assigned To',
      ],
      ...rows.map((r) => [
        r.id,
        r.businessName,
        r.referenceId,
        r.date,
        r.type,
        r.description,
        r.method,
        r.amount.toFixed(2),
        r.balanceAfter.toFixed(2),
        r.owner,
      ]),
    ],
    'wallet-transactions.csv',
  );
}

export default function SubscriptionsPage() {
  const { search } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch } = useSubscriptions();

  const [tab, setTab] = useState<TabId>('subscriptions');
  const [range, setRange] = useState<RangePreset>('thisMonth');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [draftFilters, setDraftFilters] = useState<Filters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [selectedSubs, setSelectedSubs] = useState<string[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<string[]>([]);
  const [dialog, setDialog] = useState<{ item: SubscriptionItem; mode: 'details' | 'more' } | null>(
    null,
  );

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const rangeSubscriptions = data.subscriptions.filter((r) =>
    matchesRange(r.startDate, range, customFrom, customTo),
  );
  const rangeWallet = data.walletTransactions.filter((tx) =>
    matchesRange(tx.date, range, customFrom, customTo),
  );

  const counts = {
    Active: rangeSubscriptions.filter((r) => r.status === 'Active').length,
    'Trial active': rangeSubscriptions.filter((r) => r.status === 'Trial active').length,
    Pending: rangeSubscriptions.filter((r) => r.status === 'Pending').length,
    Expired: rangeSubscriptions.filter((r) => r.status === 'Expired').length,
  };

  const activeWalletCount = new Set(rangeWallet.map((tx) => tx.tenantId)).size;
  const walletSuccessCount = rangeWallet.filter((tx) => tx.status === 'Success').length;
  const walletSuccessRate = rangeWallet.length
    ? ((walletSuccessCount / rangeWallet.length) * 100).toFixed(1)
    : '0.0';

  const filteredSubs = rangeSubscriptions.filter((row) => {
    const haystack = [row.businessName, row.referenceId, row.gateway, row.gatewayPlanId, row.id]
      .join(' ')
      .toLowerCase();
    return (
      [search, appliedFilters.query].every((term) =>
        haystack.includes(term.trim().toLowerCase()),
      ) &&
      (!appliedFilters.status || row.status === appliedFilters.status) &&
      (!appliedFilters.plan || row.plan === appliedFilters.plan) &&
      (!appliedFilters.gateway || row.gateway === appliedFilters.gateway) &&
      (!appliedFilters.owner || row.owner === appliedFilters.owner) &&
      (!appliedFilters.cycle || row.cycle === appliedFilters.cycle)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredSubs.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visibleSubs = filteredSubs.slice(startIdx, startIdx + pageSize);
  const chosenSubs = filteredSubs.filter((r) => selectedSubs.includes(r.id));
  const chosenWallet = rangeWallet.filter((tx) => selectedWallet.includes(tx.id));
  const allVisibleSubsSelected =
    visibleSubs.length > 0 && visibleSubs.every((r) => selectedSubs.includes(r.id));

  function toggleAllVisibleSubs() {
    const ids = visibleSubs.map((r) => r.id);
    setSelectedSubs((prev) =>
      allVisibleSubsSelected
        ? prev.filter((id) => !ids.includes(id))
        : [...new Set([...prev, ...ids])],
    );
  }

  function changeRange(next: RangePreset) {
    setRange(next);
    setPage(1);
    setSelectedSubs([]);
    setSelectedWallet([]);
  }

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...draftFilters, [key]: value };
    setDraftFilters(next);
    setAppliedFilters(next);
    setPage(1);
    setSelectedSubs([]);
  }

  function apply(e: React.FormEvent) {
    e.preventDefault();
    setAppliedFilters(draftFilters);
    setPage(1);
    setSelectedSubs([]);
  }

  function reset() {
    setDraftFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(1);
    setSelectedSubs([]);
  }

  return (
    <div className="sub">
      <PageHeader
        title={tab === 'subscriptions' ? 'Subscriptions' : 'Wallet Transactions'}
        subtitle={tab === 'wallet' ? `${rangeWallet.length} total transactions` : undefined}
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        breadcrumbs={
          tab === 'subscriptions'
            ? [{ label: 'Dashboard', to: paths.dashboard }, { label: 'Subscriptions' }]
            : [
                { label: 'Dashboard', to: paths.dashboard },
                { label: 'Subscriptions', to: paths.subscriptions },
                { label: 'Wallet Transactions' },
              ]
        }
        actions={
          <button
            type="button"
            className="sub-btn-primary"
            onClick={() =>
              tab === 'subscriptions'
                ? exportSubscriptionsCsv(chosenSubs.length ? chosenSubs : filteredSubs)
                : exportWalletCsv(chosenWallet.length ? chosenWallet : rangeWallet)
            }
          >
            <Icon name="download" size={16} />
            {tab === 'subscriptions'
              ? `Export Report${chosenSubs.length ? ` (${chosenSubs.length})` : ''}`
              : `Export transactions${chosenWallet.length ? ` (${chosenWallet.length})` : ''}`}
          </button>
        }
      />

      {/* Date range strip */}
      <div className="sub-range-bar">
        <span className="sub-range-label">
          <Icon name="calendar" size={15} />
          {getRangeLabel(range, customFrom, customTo)}
        </span>
        <div className="sub-range-buttons" role="group" aria-label="Date range">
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
              onClick={() => changeRange(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {range === 'custom' && (
          <div className="sub-custom-dates">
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
        <small className="sub-as-of">As of {data.asOfDate}</small>
      </div>

      {/* Tabs + summary pills */}
      <div className="sub-tabs-row">
        <div className="sub-tabs" role="tablist" aria-label="Subscription views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'subscriptions'}
            onClick={() => {
              setTab('subscriptions');
              setPage(1);
            }}
          >
            Subscriptions <span className="sub-tab-count">{rangeSubscriptions.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'wallet'}
            onClick={() => {
              setTab('wallet');
              setPage(1);
            }}
          >
            Wallet transactions <span className="sub-tab-count">{rangeWallet.length}</span>
          </button>
        </div>

        {tab === 'subscriptions' ? (
          <div className="sub-status-counts" aria-label="Subscription status summary">
            <span className="sub-pill active">Active {counts.Active}</span>
            <span className="sub-pill trial">Trial active {counts['Trial active']}</span>
            <span className="sub-pill pending">Pending {counts.Pending}</span>
            <span className="sub-pill expired">Expired {counts.Expired}</span>
          </div>
        ) : (
          <div className="sub-status-counts" aria-label="Wallet summary pills">
            <span className="sub-pill info">{activeWalletCount} active tenant wallets</span>
            <span className="sub-pill active">Success rate {walletSuccessRate}%</span>
          </div>
        )}
      </div>

      {tab === 'subscriptions' ? (
        <>
          {/* Filter card */}
          <form className="sub-card sub-filters" onSubmit={apply}>
            <label className="sub-search-field">
              <Icon name="search" size={15} />
              <input
                type="search"
                aria-label="Business, ID or payment"
                placeholder="Business, ID or payment"
                value={draftFilters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
              />
            </label>

            <select
              aria-label="All statuses"
              value={draftFilters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {subscriptionStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="All plans"
              value={draftFilters.plan}
              onChange={(e) => updateFilter('plan', e.target.value)}
            >
              <option value="">All plans</option>
              {subscriptionPlans.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              aria-label="All gateways"
              value={draftFilters.gateway}
              onChange={(e) => updateFilter('gateway', e.target.value)}
            >
              <option value="">All gateways</option>
              {subscriptionGateways.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              aria-label="Assigned to"
              value={draftFilters.owner}
              onChange={(e) => updateFilter('owner', e.target.value)}
            >
              <option value="">Assigned to</option>
              {subscriptionOwners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <select
              aria-label="All cycles"
              value={draftFilters.cycle}
              onChange={(e) => updateFilter('cycle', e.target.value)}
            >
              <option value="">All cycles</option>
              {subscriptionCycles.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button type="submit" className="sub-btn-primary">
              Apply filters
            </button>
            <button type="button" onClick={reset}>
              Reset
            </button>
          </form>

          {/* Main table card */}
          <section className="sub-card sub-table-card">
            {visibleSubs.length ? (
              <div className="sub-table-wrap">
                <table aria-label="Subscriptions">
                  <thead>
                    <tr>
                      <th className="sub-check-col">
                        <input
                          type="checkbox"
                          aria-label="Select all visible subscriptions"
                          checked={allVisibleSubsSelected}
                          ref={(el) => {
                            if (el) {
                              const some = visibleSubs.some((r) => selectedSubs.includes(r.id));
                              el.indeterminate = some && !allVisibleSubsSelected;
                            }
                          }}
                          onChange={toggleAllVisibleSubs}
                        />
                      </th>
                      <th>Business / ID</th>
                      <th>Plan / Cycle</th>
                      <th>Incl. GST</th>
                      <th>Credit</th>
                      <th>Paid</th>
                      <th>Gateway / ID</th>
                      <th>Start / End</th>
                      <th>Status / Kind</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSubs.map((row) => (
                      <tr key={row.id} aria-selected={selectedSubs.includes(row.id)}>
                        <td className="sub-check-col">
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.businessName} ${row.id}`}
                            checked={selectedSubs.includes(row.id)}
                            onChange={() =>
                              setSelectedSubs((prev) =>
                                prev.includes(row.id)
                                  ? prev.filter((id) => id !== row.id)
                                  : [...prev, row.id],
                              )
                            }
                          />
                        </td>
                        <td>
                          <Link
                            className="sub-business-link"
                            to={tenantProfilePath(row.tenantId)}
                            state={{ from: { to: paths.subscriptions, label: 'Subscriptions' } }}
                          >
                            <strong>{row.businessName}</strong>
                            <small>{row.referenceId}</small>
                          </Link>
                        </td>
                        <td>
                          <strong>{row.plan}</strong>
                          <small>{row.cycle}</small>
                        </td>
                        <td>{formatInr(row.inclGst)}</td>
                        <td className={row.credit < 0 ? 'sub-credit' : undefined}>
                          {row.credit < 0 ? `-${formatInr(Math.abs(row.credit))}` : '—'}
                        </td>
                        <td>
                          <strong>{formatInr(row.paid)}</strong>
                        </td>
                        <td>
                          {row.gateway}
                          <small>{row.gatewayPlanId}</small>
                        </td>
                        <td>
                          {formatDate(row.startDate)}
                          <small>{formatDate(row.endDate)}</small>
                        </td>
                        <td>
                          <span className={`sub-pill ${statusClass[row.status]}`}>
                            {row.status}
                          </span>
                          <small>{row.kind}</small>
                        </td>
                        <td>
                          <div className="sub-row-actions">
                            <button
                              type="button"
                              onClick={() => setDialog({ item: row, mode: 'details' })}
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              className="sub-icon-btn"
                              aria-label={`More actions for ${row.businessName}`}
                              onClick={() => setDialog({ item: row, mode: 'more' })}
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
              <p className="sub-empty">
                No subscriptions match the selected date range or filters.
              </p>
            )}

            {/* Pagination */}
            <div className="sub-foot">
              <span aria-live="polite">
                Showing {filteredSubs.length ? startIdx + 1 : 0}–
                {Math.min(filteredSubs.length, startIdx + pageSize)} of {filteredSubs.length}{' '}
                subscriptions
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
              <span>
                Page {currentPage} of {totalPages} · {pageSize} per page
              </span>
            </div>
          </section>
        </>
      ) : (
        <WalletTransactionsPanel
          rows={rangeWallet}
          globalSearch={search}
          page={page}
          setPage={setPage}
          selectedIds={selectedWallet}
          onSelectionChange={setSelectedWallet}
        />
      )}

      {dialog && (
        <SubscriptionDialog
          item={dialog.item}
          mode={dialog.mode}
          close={() => setDialog(null)}
          exportRow={(row) => exportSubscriptionsCsv([row])}
        />
      )}
    </div>
  );
}
