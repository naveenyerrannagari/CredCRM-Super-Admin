import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import type { ActivityLogItem } from './activityLogs.types';
import { useActivityLogs } from './useActivityLogs';
import './activity-logs.css';

type RangePreset = 'all' | 'thisMonth' | 'lastMonth';
type ModuleTab = 'all' | 'Wallet' | 'Subscription';

interface Filters {
  query: string;
  role: string;
  action: string;
  status: string;
}

const emptyFilters: Filters = { query: '', role: '', action: '', status: '' };

const formatDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function matchesRange(isoDate: string, range: RangePreset) {
  if (range === 'all') return true;
  if (range === 'thisMonth') return isoDate >= '2026-12-01' && isoDate <= '2026-12-31';
  return isoDate >= '2026-11-01' && isoDate <= '2026-11-30';
}

function getRangeLabel(range: RangePreset) {
  if (range === 'all') return 'All dates';
  if (range === 'thisMonth') return '01 Dec 2026 – 25 Dec 2026';
  return '01 Nov 2026 – 30 Nov 2026';
}

function exportAuditCsv(rows: ActivityLogItem[]) {
  downloadCsv(
    [
      [
        'Log ID',
        'Date',
        'Time',
        'Tenant Name',
        'Tenant ID',
        'Module',
        'Activity',
        'Detail',
        'Role',
        'Actor',
        'Source',
        'Status',
      ],
      ...rows.map((r) => [
        r.id,
        r.date,
        r.time,
        r.tenantName,
        r.tenantId,
        r.module,
        r.action,
        r.detail,
        r.role,
        r.actorName,
        r.source,
        r.status,
      ]),
    ],
    'activity-logs.csv',
  );
}

function LogDetailDialog({ item, close }: { item: ActivityLogItem; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);

  return (
    <dialog ref={ref} className="al-dialog" onCancel={close} aria-labelledby="al-detail-title">
      <div className="al-dialog-head">
        <div>
          <h2 id="al-detail-title">{item.action}</h2>
          <small className="al-muted">
            {item.id} · {formatDate(item.date)}, {item.time}
          </small>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <dl className="al-dialog-grid">
        <div>
          <dt>Tenant</dt>
          <dd>
            {item.tenantName} ({item.tenantId})
          </dd>
        </div>
        <div>
          <dt>Module</dt>
          <dd>
            <span className={`al-module ${item.module.toLowerCase()}`}>{item.module}</span>
          </dd>
        </div>
        <div>
          <dt>Performed by</dt>
          <dd>
            {item.role} ({item.actorName})
          </dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>{item.source}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`al-status ${item.status.toLowerCase()}`}>{item.status}</span>
          </dd>
        </div>
        <div className="al-dialog-wide">
          <dt>Audit summary</dt>
          <dd>{item.detail}</dd>
        </div>
      </dl>

      <div className="al-dialog-foot">
        <button type="button" onClick={close}>
          Close
        </button>
        <Link
          className="al-btn-primary al-link-btn"
          to={tenantProfilePath(item.tenantId)}
          state={{ from: { to: paths.activityLogs, label: 'Activity Logs' } }}
        >
          View Tenant Profile
        </Link>
      </div>
    </dialog>
  );
}

export default function ActivityLogsPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch } = useActivityLogs();

  const [range, setRange] = useState<RangePreset>('thisMonth');
  const [tab, setTab] = useState<ModuleTab>('all');
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const rangeLogs = data.logs.filter((log) => matchesRange(log.date, range));
  const walletCount = rangeLogs.filter((l) => l.module === 'Wallet').length;
  const subCount = rangeLogs.filter((l) => l.module === 'Subscription').length;
  const actions = [...new Set(data.logs.map((l) => l.action))];

  const tabLogs = tab === 'all' ? rangeLogs : rangeLogs.filter((l) => l.module === tab);

  const filtered = tabLogs
    .filter((log) => {
      const haystack = [log.id, log.tenantName, log.tenantId, log.action, log.detail, log.actorName]
        .join(' ')
        .toLowerCase();
      return (
        [globalSearch, applied.query].every((term) =>
          haystack.includes(term.trim().toLowerCase()),
        ) &&
        (!applied.role || log.role === applied.role) &&
        (!applied.action || log.action === applied.action) &&
        (!applied.status || log.status === applied.status)
      );
    })
    .slice();

  if (sortOrder === 'oldest') filtered.reverse();

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setApplied(next);
    setPage(1);
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    setApplied(draft);
    setPage(1);
  }

  function resetFilters() {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
    setPage(1);
  }

  return (
    <div className="al">
      {notice && (
        <div className="al-notice" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <PageHeader
        title="Activity Logs"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        badge={<span className="al-count-badge">{rangeLogs.length} records</span>}
        subtitle="Review administrative actions, wallet changes and subscription upgrades."
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Activity Logs' }]}
        actions={
          <div className="al-header-actions">
            <button
              type="button"
              onClick={() => {
                void refetch();
                setNotice('Activity logs refreshed.');
              }}
            >
              <Icon name="history" size={15} />
              Refresh logs
            </button>
            <button
              type="button"
              className="al-btn-primary"
              onClick={() => exportAuditCsv(filtered)}
            >
              <Icon name="download" size={15} />
              Export audit trail
            </button>
          </div>
        }
      />

      {/* Date Range Bar */}
      <div className="al-range-bar">
        <div className="al-range-buttons" role="group" aria-label="Log date range">
          {(
            [
              ['all', 'All'],
              ['thisMonth', 'This month'],
              ['lastMonth', 'Last month'],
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

        <span className="al-window-pill">
          <Icon name="calendar" size={15} />
          {getRangeLabel(range)}
        </span>

        <small className="al-as-of">{data.asOfDate} · Sample audit records</small>
      </div>

      {/* Tabs */}
      <div className="al-tabs-row" role="tablist" aria-label="Activity module filter">
        {(
          [
            ['all', `All activity (${rangeLogs.length})`],
            ['Wallet', `Wallet (${walletCount})`],
            ['Subscription', `Subscriptions (${subCount})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Card: Filters + Table + Footer */}
      <section className="al-card al-main-card">
        <form className="al-filters" onSubmit={applyFilters}>
          <label className="al-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              aria-label="Search tenant or activity"
              placeholder="Search tenant or activity..."
              value={draft.query}
              onChange={(e) => updateFilter('query', e.target.value)}
            />
          </label>
          <select
            aria-label="All roles"
            value={draft.role}
            onChange={(e) => updateFilter('role', e.target.value)}
          >
            <option value="">All roles</option>
            <option value="Super Admin">Super Admin</option>
            <option value="Tenant Admin">Tenant Admin</option>
            <option value="System">System</option>
          </select>
          <select
            aria-label="All actions"
            value={draft.action}
            onChange={(e) => updateFilter('action', e.target.value)}
          >
            <option value="">All actions</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
          <select
            aria-label="All statuses"
            value={draft.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
            <option value="Warning">Warning</option>
          </select>
          <button type="submit" className="al-btn-primary">
            <Icon name="filter" size={14} />
            Apply filters
          </button>
          <button type="button" onClick={resetFilters}>
            Reset
          </button>
          <button
            type="button"
            className="al-sort-btn"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
          >
            {sortOrder === 'newest' ? 'Newest first ↓' : 'Oldest first ↑'}
          </button>
        </form>

        {visible.length ? (
          <div className="al-table-wrap">
            <table aria-label="Activity logs">
              <thead>
                <tr>
                  <th>Date &amp; time</th>
                  <th>Tenant name</th>
                  <th>Module</th>
                  <th>Activity</th>
                  <th>Performed by</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((log) => (
                  <tr key={log.id}>
                    <td>
                      {formatDate(log.date)}
                      <small>{log.time}</small>
                    </td>
                    <td>
                      <Link
                        className="al-tenant-link"
                        to={tenantProfilePath(log.tenantId)}
                        state={{ from: { to: paths.activityLogs, label: 'Activity Logs' } }}
                      >
                        <strong>{log.tenantName}</strong>
                      </Link>
                    </td>
                    <td>
                      <span className={`al-module ${log.module.toLowerCase()}`}>{log.module}</span>
                    </td>
                    <td>{log.action}</td>
                    <td>{log.role}</td>
                    <td>
                      <span className={`al-status ${log.status.toLowerCase()}`}>
                        {log.status === 'Success' && '✓ '}
                        {log.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="al-view-btn"
                        aria-label={`View ${log.id}`}
                        onClick={() => setSelectedLog(log)}
                      >
                        <Icon name="eye" size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="al-empty">No activity logs match your filters.</p>
        )}

        <div className="al-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} activity logs
          </span>

          <div className="al-pages">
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
          </div>

          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[5, 10, 25].map((n) => (
              <option key={n} value={n}>
                Show {n} rows
              </option>
            ))}
          </select>
        </div>
      </section>

      {selectedLog && <LogDetailDialog item={selectedLog} close={() => setSelectedLog(null)} />}
    </div>
  );
}
