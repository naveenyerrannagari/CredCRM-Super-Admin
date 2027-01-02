import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { NotifyDialog, RenewActionDialog } from './RenewalsDialogs';
import type { RenewalItem } from './renewals.types';
import { useRenewals } from './useRenewals';
import './renewals.css';

type TabId = 'all' | 'today' | 'week' | 'trials' | 'unnotified';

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

function daysTone(daysLeft: number) {
  if (daysLeft <= 1) return 'urgent';
  if (daysLeft <= 4) return 'soon';
  return 'calm';
}

function daysLabel(daysLeft: number) {
  if (daysLeft === 0) return 'Today';
  if (daysLeft === 1) return '1 day left';
  return `${daysLeft} days left`;
}

function exportRenewalsCsv(rows: RenewalItem[]) {
  downloadCsv(
    [
      [
        'Business Name',
        'Reference ID',
        'Plan',
        'Cycle',
        'Expiry Date',
        'Days Left',
        'Incl. GST',
        'Reminder Status',
        'Last Reminder',
      ],
      ...rows.map((r) => [
        r.businessName,
        r.referenceId,
        r.plan,
        r.cycle,
        r.expiryDate,
        r.daysLeft,
        r.inclGst.toFixed(2),
        r.reminderStatus,
        r.lastReminderChannel
          ? `${r.lastReminderChannel} (${r.lastReminderTime ?? ''})`
          : 'Not notified',
      ]),
    ],
    'renewals.csv',
  );
}

export default function RenewalsPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch, sendReminder, completeRenewal } = useRenewals();

  const [tab, setTab] = useState<TabId>('all');
  const [query, setQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [reminderFilter, setReminderFilter] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [notifyTargets, setNotifyTargets] = useState<RenewalItem[] | null>(null);
  const [renewTarget, setRenewTarget] = useState<RenewalItem | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const items = data.items;
  const paidItems = items.filter((r) => r.plan !== 'Free Trial');
  const todayItems = items.filter((r) => r.daysLeft === 0);
  const next10Items = items.filter((r) => r.daysLeft >= 1 && r.daysLeft <= 10);
  const trialItems = items.filter((r) => r.plan === 'Free Trial');
  const unnotifiedItems = items.filter((r) => r.reminderStatus === 'Not notified');

  const renewalValue = paidItems.reduce((sum, r) => sum + r.inclGst, 0);
  const dueTodayValue = todayItems.reduce((sum, r) => sum + r.inclGst, 0);
  const next10Value = next10Items.reduce((sum, r) => sum + r.inclGst, 0);

  const tabRows =
    tab === 'today'
      ? todayItems
      : tab === 'week'
        ? next10Items
        : tab === 'trials'
          ? trialItems
          : tab === 'unnotified'
            ? unnotifiedItems
            : items;

  const filtered = tabRows.filter((row) => {
    const haystack = [row.businessName, row.referenceId, row.plan].join(' ').toLowerCase();
    return (
      [globalSearch, query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!planFilter || row.plan === planFilter) &&
      (!reminderFilter || row.reminderStatus === reminderFilter)
    );
  });

  const shownTotal = filtered.reduce((sum, r) => sum + r.inclGst, 0);
  const allVisibleSelected =
    filtered.length > 0 && filtered.every((row) => selected.includes(row.id));

  function toggleRow(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAllVisible() {
    const visibleIds = filtered.map((r) => r.id);
    if (allVisibleSelected) {
      setSelected((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelected((prev) => [...new Set([...prev, ...visibleIds])]);
    }
  }

  function openBulkReminder() {
    const chosen = items.filter((r) => selected.includes(r.id));
    setNotifyTargets(chosen.length ? chosen : unnotifiedItems.length ? unnotifiedItems : filtered);
  }

  function reset() {
    setQuery('');
    setPlanFilter('');
    setReminderFilter('');
  }

  return (
    <div className="rn">
      {notice && (
        <div className="rn-notice" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <PageHeader
        title="Renewals & expiring plans"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        subtitle={`As of ${data.asOfDate} / ${items.length} records in this preview`}
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Renewals' }]}
        actions={
          <div className="rn-header-actions">
            <span className="rn-window-pill">
              <Icon name="calendar" size={15} />
              {data.windowLabel}
            </span>
            <button
              type="button"
              className="rn-btn-primary"
              disabled={!items.length}
              onClick={openBulkReminder}
            >
              <Icon name="bell" size={15} />
              Send bulk reminder{selected.length ? ` (${selected.length})` : ''}
            </button>
            <button type="button" onClick={() => exportRenewalsCsv(filtered)}>
              <Icon name="download" size={15} />
              Export CSV
            </button>
          </div>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="rn-kpis" aria-label="Renewal summary metrics">
        <article className="rn-card rn-kpi">
          <div className="rn-kpi-top">
            <span>Renewal value</span>
            <i className="rn-kpi-icon blue">₹</i>
          </div>
          <strong>{formatInr(renewalValue)}</strong>
          <small>{paidItems.length} paid plans · incl. 18% GST</small>
        </article>

        <article className="rn-card rn-kpi">
          <div className="rn-kpi-top">
            <span>Expiring today</span>
            <i className="rn-kpi-icon red">
              <Icon name="history" size={16} />
            </i>
          </div>
          <strong>{todayItems.length}</strong>
          <small>{formatInr(dueTodayValue)} due today</small>
        </article>

        <article className="rn-card rn-kpi">
          <div className="rn-kpi-top">
            <span>Next 10 days</span>
            <i className="rn-kpi-icon amber">
              <Icon name="calendar" size={16} />
            </i>
          </div>
          <strong>{next10Items.length}</strong>
          <small>{formatInr(next10Value)} after today</small>
        </article>

        <article className="rn-card rn-kpi">
          <div className="rn-kpi-top">
            <span>Trials ending</span>
            <i className="rn-kpi-icon purple">
              <Icon name="layers" size={16} />
            </i>
          </div>
          <strong>{trialItems.length}</strong>
          <small>₹0 until a paid plan is chosen</small>
        </article>
      </div>

      {/* Tabs Row */}
      <div className="rn-tabs-row">
        <div className="rn-tabs" role="tablist" aria-label="Renewal views">
          {(
            [
              ['all', `All plans (${items.length})`],
              ['today', `Today (${todayItems.length})`],
              ['week', `Next 10 days (${next10Items.length})`],
              ['trials', `Trials ending (${trialItems.length})`],
              ['unnotified', `Not notified (${unnotifiedItems.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <small className="rn-currency">Amounts in INR</small>
      </div>

      {/* Filter Card + Table */}
      <section className="rn-card rn-main-card">
        <div className="rn-filters">
          <label className="rn-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              aria-label="Search tenant name or ID"
              placeholder="Search tenant name or ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="All plans"
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
          >
            <option value="">All plans</option>
            <option value="Basic">Basic</option>
            <option value="Premium">Premium</option>
            <option value="Professional">Professional</option>
            <option value="Free Trial">Free Trial</option>
          </select>
          <select
            aria-label="All reminders"
            value={reminderFilter}
            onChange={(e) => setReminderFilter(e.target.value)}
          >
            <option value="">All reminders</option>
            <option value="Notified">Notified</option>
            <option value="Not notified">Not notified</option>
            <option value="Scheduled">Scheduled</option>
          </select>
          <button type="button" onClick={reset}>
            Reset
          </button>
        </div>

        {filtered.length ? (
          <div className="rn-table-wrap">
            <table aria-label="Renewals and expiring plans">
              <thead>
                <tr>
                  <th className="rn-check-col">
                    <input
                      type="checkbox"
                      aria-label="Select all visible renewals"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th>Business name / ID</th>
                  <th>Plan &amp; cycle</th>
                  <th>Expiry date</th>
                  <th>Time left</th>
                  <th>Incl. GST</th>
                  <th>Last reminder</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isTrial = row.plan === 'Free Trial';
                  return (
                    <tr key={row.id}>
                      <td className="rn-check-col">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.businessName}`}
                          checked={selected.includes(row.id)}
                          onChange={() => toggleRow(row.id)}
                        />
                      </td>
                      <td>
                        <Link
                          className="rn-business-link"
                          to={tenantProfilePath(row.tenantId)}
                          state={{ from: { to: paths.renewals, label: 'Renewals' } }}
                        >
                          <strong>{row.businessName}</strong>
                          <small>{row.referenceId}</small>
                        </Link>
                      </td>
                      <td>
                        <span className={isTrial ? 'rn-trial-name' : ''}>{row.plan}</span>
                        <small>{row.cycle}</small>
                      </td>
                      <td>{formatDate(row.expiryDate)}</td>
                      <td>
                        <span className={`rn-pill ${daysTone(row.daysLeft)}`}>
                          {daysLabel(row.daysLeft)}
                        </span>
                      </td>
                      <td>
                        <strong>{formatInr(row.inclGst)}</strong>
                      </td>
                      <td>
                        {row.lastReminderChannel ? (
                          <>
                            <span>{row.lastReminderChannel}</span>
                            <small>{row.lastReminderTime}</small>
                          </>
                        ) : (
                          <span className="rn-muted">Not notified</span>
                        )}
                      </td>
                      <td>
                        <div className="rn-row-actions">
                          <button type="button" onClick={() => setNotifyTargets([row])}>
                            <Icon name="bell" size={14} />
                            Notify
                          </button>
                          <button
                            type="button"
                            className={isTrial ? 'rn-btn-primary' : undefined}
                            onClick={() => setRenewTarget(row)}
                          >
                            {isTrial ? 'Convert' : 'Renew'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rn-empty">No renewals match your filters.</p>
        )}

        <div className="rn-foot">
          <span>
            {filtered.length} of {items.length} records shown · {selected.length} selected
          </span>
          <strong>Shown total {formatInr(shownTotal)}</strong>
        </div>
      </section>

      {notifyTargets && (
        <NotifyDialog
          targets={notifyTargets}
          close={() => setNotifyTargets(null)}
          onSend={(channel) => {
            sendReminder(
              notifyTargets.map((t) => t.id),
              channel,
            );
            setSelected([]);
            setNotice(
              `Reminder sent via ${channel} to ${notifyTargets.length} ${
                notifyTargets.length === 1 ? 'tenant' : 'tenants'
              }.`,
            );
          }}
        />
      )}

      {renewTarget && (
        <RenewActionDialog
          item={renewTarget}
          close={() => setRenewTarget(null)}
          onConfirm={(plan, cycle) => {
            completeRenewal(renewTarget.id);
            setSelected((prev) => prev.filter((id) => id !== renewTarget.id));
            setNotice(
              `${renewTarget.businessName} ${
                renewTarget.plan === 'Free Trial' ? 'converted to' : 'renewed on'
              } ${plan} (${cycle}).`,
            );
          }}
        />
      )}
    </div>
  );
}
