import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { env } from '../../config/env';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { ConvertDemoDialog, DemoDetailsDialog, ScheduleDemoDialog } from './DemosDialogs';
import { demoIntents, demoReps, demoStatuses } from './demos.mock';
import type { DemoItem } from './demos.types';
import { useDemos } from './useDemos';
import './demos.css';

const pageSize = 10;
type TabId = 'all' | 'booked' | 'assigned' | 'completed' | 'ready';

interface Filters {
  query: string;
  status: string;
  rep: string;
  intent: string;
  dateRange: 'all' | 'today' | 'thisMonth' | 'lastMonth';
}

const emptyFilters: Filters = {
  query: '',
  status: '',
  rep: '',
  intent: '',
  dateRange: 'all',
};

function formatDemoDate(iso: string, today: string) {
  if (iso === today) return 'Today';
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function intentClass(intent: DemoItem['intent']) {
  if (intent === 'Ready to Convert') return 'ready';
  if (intent === 'Under Review') return 'review';
  if (intent === 'Interested') return 'interested';
  if (intent === 'Not Interested') return 'not-interested';
  return 'pending';
}

function exportDemosCsv(rows: DemoItem[]) {
  downloadCsv(
    [
      [
        'Demo ID',
        'Tenant Name',
        'Reference ID',
        'Date',
        'Time',
        'Contact',
        'Phone',
        'Assigned To',
        'Status',
        'Conversion Intent',
        'Remarks',
      ],
      ...rows.map((r) => [
        r.id,
        r.businessName,
        r.referenceId,
        r.date,
        r.time,
        r.contactName,
        r.phone,
        r.assignedTo,
        r.status,
        r.intent,
        r.remarks,
      ]),
    ],
    'demos-schedule.csv',
  );
}

export default function DemosPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch, scheduleDemo, updateDemo } = useDemos();

  const [tab, setTab] = useState<TabId>('all');
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [showSchedule, setShowSchedule] = useState(false);
  const [detailTarget, setDetailTarget] = useState<DemoItem | null>(null);
  const [convertTarget, setConvertTarget] = useState<DemoItem | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const demos = data.demos;
  const bookedCount = demos.filter((d) => d.status === 'Booked').length;
  const todayCount = demos.filter((d) => d.date === data.asOfDate).length;
  const upcomingCount = demos.filter((d) => d.date > data.asOfDate).length;
  const assignedCount = demos.filter((d) => d.status === 'Assigned').length;
  const completedCount = demos.filter((d) => d.status === 'Completed').length;
  const readyCount = demos.filter((d) => d.intent === 'Ready to Convert').length;
  const completedPct = demos.length ? ((completedCount / demos.length) * 100).toFixed(1) : '0.0';

  const tabRows =
    tab === 'booked'
      ? demos.filter((d) => d.status === 'Booked')
      : tab === 'assigned'
        ? demos.filter((d) => d.status === 'Assigned')
        : tab === 'completed'
          ? demos.filter((d) => d.status === 'Completed')
          : tab === 'ready'
            ? demos.filter((d) => d.intent === 'Ready to Convert')
            : demos;

  const filtered = tabRows.filter((row) => {
    const haystack = [row.businessName, row.referenceId, row.assignedTo, row.contactName, row.id]
      .join(' ')
      .toLowerCase();
    const matchesDate =
      applied.dateRange === 'all' ||
      (applied.dateRange === 'today' && row.date === data.asOfDate) ||
      (applied.dateRange === 'thisMonth' && row.date >= '2026-12-01' && row.date <= '2026-12-31') ||
      (applied.dateRange === 'lastMonth' && row.date >= '2026-11-01' && row.date <= '2026-11-30');
    return (
      [globalSearch, applied.query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!applied.status || row.status === applied.status) &&
      (!applied.rep || row.assignedTo === applied.rep) &&
      (!applied.intent || row.intent === applied.intent) &&
      matchesDate
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  const allVisibleSelected =
    visible.length > 0 && visible.every((row) => selected.includes(row.id));

  function toggleAll() {
    const ids = visible.map((r) => r.id);
    if (allVisibleSelected) setSelected((prev) => prev.filter((id) => !ids.includes(id)));
    else setSelected((prev) => [...new Set([...prev, ...ids])]);
  }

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

  const nextId = `DEM-${1001 + demos.length}`;

  return (
    <div className="dm">
      {notice && (
        <div className="dm-notice" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <PageHeader
        title="Demos & Product Walkthroughs"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        badge={<span className="dm-count-badge">{demos.length} Total Demos</span>}
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Demos' }]}
        actions={
          <div className="dm-header-actions">
            <button type="button" className="dm-btn-primary" onClick={() => setShowSchedule(true)}>
              <Icon name="plus" size={15} />
              Schedule Demo
            </button>
            <button type="button" onClick={() => exportDemosCsv(filtered)}>
              <Icon name="download" size={15} />
              Export Schedule
            </button>
          </div>
        }
      />

      {/* 4 Tinted Interactive KPI Summary Cards */}
      <div className="dm-kpis" aria-label="Demo summary metrics">
        {(
          [
            {
              id: 'booked',
              tone: 'blue',
              icon: 'calendar',
              label: 'Booked Demos',
              value: bookedCount,
              note: `${todayCount} scheduled today · ${upcomingCount} upcoming`,
            },
            {
              id: 'assigned',
              tone: 'purple',
              icon: 'users',
              label: 'Assigned to Reps',
              value: assignedCount,
              note: `Distributed across ${demoReps.length} active reps`,
            },
            {
              id: 'completed',
              tone: 'green',
              icon: 'active',
              label: 'Completed Demos',
              value: completedCount,
              note: `${completedPct}% of demos completed`,
            },
            {
              id: 'ready',
              tone: 'amber',
              icon: 'trend',
              label: 'Ready to Convert to Plan',
              value: readyCount,
              note: 'High intent · Trial conversion pending',
            },
          ] as const
        ).map((card) => {
          const isActive = tab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`dm-kpi ${card.tone}`}
              aria-pressed={isActive}
              onClick={() => {
                setTab(isActive ? 'all' : card.id);
                setPage(1);
              }}
            >
              <div className="dm-kpi-head">
                <Icon name={card.icon} size={16} />
                <span>{card.label}</span>
              </div>
              <strong>{card.value}</strong>
              <small>{card.note}</small>
            </button>
          );
        })}
      </div>

      {/* Tabs Row */}
      <div className="dm-tabs-row" role="tablist" aria-label="Demo filter tabs">
        {(
          [
            ['all', `All Demos (${demos.length})`],
            ['booked', `Booked / Upcoming (${bookedCount})`],
            ['assigned', `Assigned (${assignedCount})`],
            ['completed', `Completed (${completedCount})`],
            ['ready', `Ready to Convert (${readyCount})`],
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

      {/* Filter Bar + Table Card */}
      <section className="dm-card dm-main-card">
        <form className="dm-filters" onSubmit={applyFilters}>
          <label className="dm-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              aria-label="Search tenant, rep, or ID"
              placeholder="Search tenant, rep, or ID..."
              value={draft.query}
              onChange={(e) => updateFilter('query', e.target.value)}
            />
          </label>
          <select
            aria-label="Demo status filter"
            value={draft.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">Status: All</option>
            {demoStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Assigned rep filter"
            value={draft.rep}
            onChange={(e) => updateFilter('rep', e.target.value)}
          >
            <option value="">Assigned To: All Reps</option>
            {demoReps.map((rep) => (
              <option key={rep} value={rep}>
                {rep}
              </option>
            ))}
          </select>
          <select
            aria-label="Conversion intent filter"
            value={draft.intent}
            onChange={(e) => updateFilter('intent', e.target.value)}
          >
            <option value="">Intent: All</option>
            {demoIntents.map((intent) => (
              <option key={intent} value={intent}>
                {intent}
              </option>
            ))}
          </select>
          <select
            aria-label="Demo date filter"
            value={draft.dateRange}
            onChange={(e) => updateFilter('dateRange', e.target.value as Filters['dateRange'])}
          >
            <option value="all">Date: All Dates</option>
            <option value="today">Today</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
          </select>
          <button type="submit" className="dm-btn-primary">
            Apply Filters
          </button>
          <button type="button" onClick={resetFilters}>
            Reset
          </button>
        </form>

        {visible.length ? (
          <div className="dm-table-wrap">
            <table aria-label="Demos and product walkthroughs">
              <thead>
                <tr>
                  <th className="dm-check-col">
                    <input
                      type="checkbox"
                      aria-label="Select all visible demos"
                      checked={allVisibleSelected}
                      onChange={toggleAll}
                    />
                  </th>
                  <th>Tenant Name / ID</th>
                  <th>Demo Date &amp; Time</th>
                  <th>Contact / Phone</th>
                  <th>Assigned To</th>
                  <th>Demo Status</th>
                  <th>Conversion Intent</th>
                  <th>Remarks / Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id}>
                    <td className="dm-check-col">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.businessName}`}
                        checked={selected.includes(row.id)}
                        onChange={() =>
                          setSelected((prev) =>
                            prev.includes(row.id)
                              ? prev.filter((id) => id !== row.id)
                              : [...prev, row.id],
                          )
                        }
                      />
                    </td>
                    <td>
                      <Link
                        className="dm-tenant-link"
                        to={tenantProfilePath(row.tenantId)}
                        state={{ from: { to: paths.demos, label: 'Demos' } }}
                      >
                        <strong>{row.businessName}</strong>
                        <small>{row.referenceId}</small>
                      </Link>
                    </td>
                    <td>
                      {formatDemoDate(row.date, data.asOfDate)}
                      <small>{row.time}</small>
                    </td>
                    <td>
                      {row.contactName}
                      <small>{row.phone}</small>
                    </td>
                    <td>{row.assignedTo}</td>
                    <td>
                      <span className={`dm-status ${row.status.toLowerCase()}`}>{row.status}</span>
                    </td>
                    <td>
                      <span className={`dm-intent ${intentClass(row.intent)}`}>{row.intent}</span>
                    </td>
                    <td className="dm-remarks">{row.remarks}</td>
                    <td>
                      <div className="dm-row-actions">
                        {row.intent === 'Ready to Convert' && (
                          <button type="button" onClick={() => setConvertTarget(row)}>
                            Convert to Plan
                          </button>
                        )}
                        <button type="button" onClick={() => setDetailTarget(row)}>
                          View Details
                        </button>
                        <button
                          type="button"
                          className="dm-more-btn"
                          aria-label={`More actions for ${row.businessName}`}
                          onClick={() => setDetailTarget(row)}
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
          <p className="dm-empty">No demo bookings match your filters.</p>
        )}

        <div className="dm-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} demos
          </span>
          <div className="dm-pages">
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

      {showSchedule && (
        <ScheduleDemoDialog
          nextId={nextId}
          close={() => setShowSchedule(false)}
          onCreate={(demo) => {
            if (env.VITE_DATA_SOURCE !== 'api') scheduleDemo(demo);
            setNotice(`Demo scheduled for ${demo.businessName}.`);
          }}
        />
      )}

      {detailTarget && (
        <DemoDetailsDialog
          item={detailTarget}
          close={() => setDetailTarget(null)}
          onUpdate={(patch) => {
            updateDemo(detailTarget.id, patch);
            setNotice(`Updated demo for ${detailTarget.businessName}.`);
          }}
        />
      )}

      {convertTarget && (
        <ConvertDemoDialog
          item={convertTarget}
          close={() => setConvertTarget(null)}
          onConfirm={(plan, cycle) => {
            updateDemo(convertTarget.id, {
              status: 'Completed',
              remarks: `Converted to ${plan} (${cycle})`,
            });
            setNotice(`${convertTarget.businessName} converted to ${plan} (${cycle}).`);
          }}
        />
      )}
    </div>
  );
}
