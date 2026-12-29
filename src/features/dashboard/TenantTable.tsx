import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { env } from '../../config/env';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import { Icon } from '../../shared/components/Icon';
import { plans, tenants as mockTenants, type Tenant } from './dashboard.mock';

const columns = [
  'Plan',
  'Employee Licences',
  'Add-ons',
  'Monthly Revenue',
  'Next Event',
  'Activity Health',
  'Status',
];
const tones: Record<string, string> = {
  Active: 'green',
  'Due Soon': 'gold',
  Trial: 'purple',
  Expired: 'red',
  Inactive: 'muted',
  'Pending Approval / On Hold': 'gold',
};

function Filter({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label className="choice">
      {label === 'Filter by Sector' && <Icon name="filter" />}
      <select aria-label={label} value={value} onChange={(event) => change(event.target.value)}>
        <option value="">{label}</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      {label !== 'Filter by Sector' && <Icon name="down" />}
    </label>
  );
}
function TenantRow({
  row,
  hidden,
  targetTenantId,
}: {
  row: Tenant;
  hidden: string[];
  targetTenantId: string;
}) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const cells = [
    <span className={'pill ' + (row.plan === 'Free Trial' ? 'gold' : 'blue')}>{row.plan}</span>,
    <>
      {row.used} / {row.seats}
      {row.used === row.seats ? ' [Full]' : ''}
      <div className="licences">
        <div style={{ width: (row.used / row.seats) * 100 + '%' }} />
      </div>
    </>,
    <span className={'pill ' + (row.extras === null ? 'muted' : 'blue')}>
      {row.extras === null ? 'None' : row.extras + ' Add-on' + (row.extras === 1 ? '' : 's')}
    </span>,
    row.revenue,
    <>
      {row.date}
      <small>{row.event}</small>
    </>,
    <div className="health">
      <i className={'dot ' + row.level} />
      <div>
        {row.health}
        <small>{row.level}</small>
      </div>
    </div>,
    <span className={'pill ' + tones[row.status]}>{row.status}</span>,
  ];
  return (
    <tr
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a, input')) return;
        void navigate(tenantProfilePath(targetTenantId), {
          state: { from: { to: paths.dashboard, label: 'Dashboard' } },
        });
      }}
    >
      <th scope="row">
        <div className="tenant-name">
          <b className={row.tone}>
            {row.name
              .split(' ')
              .slice(0, 2)
              .map((word) => word[0])
              .join('')}
          </b>
          <div>
            {row.name} ({row.id})<small>{row.sector}</small>
            {expanded && <small>{row.domain}</small>}
          </div>
        </div>
      </th>
      {columns.map((column, i) =>
        hidden.includes(column) ? null : (
          <td key={column} data-label={column}>
            <div>{cells[i]}</div>
          </td>
        ),
      )}
      <td className="row-buttons">
        <div>
          <button
            aria-expanded={expanded}
            aria-label={'View ' + row.name}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Hide' : 'View'}
          </button>
          <button disabled>Manage</button>
          <button disabled aria-label="More actions">
            <Icon name="more" size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function TenantTable({ search }: { search: string }) {
  const { data: accountList } = useTenantAccounts({ enabled: env.VITE_DATA_SOURCE !== 'api' });
  const [filters, setFilters] = useState({ query: '', plan: '', status: '', sector: '' });
  const [hidden, setHidden] = useState<string[]>([]);

  const sourceTenants: Tenant[] =
    env.VITE_DATA_SOURCE === 'api'
      ? accountList.map((a) => ({
          id: a.id,
          name: a.name,
          sector: a.details?.city || a.owner || '—',
          plan: a.offer.plan,
          used: a.used,
          seats: a.seats,
          extras: null,
          revenue:
            a.offer.base === 0
              ? '₹0 (Trial)'
              : '₹' + (a.offer.base + a.offer.tax).toLocaleString('en-IN'),
          date: a.days ? `${a.days} days left` : a.offer.cycle,
          event: a.remark,
          health: a.status,
          level: a.status === 'Active' ? 'Active' : '',
          status: a.status,
          tone:
            a.offer.plan === 'Premium'
              ? 'purple'
              : a.offer.plan === 'Professional'
                ? 'green'
                : a.offer.plan === 'Free Trial'
                  ? 'gold'
                  : 'blue',
          domain: a.details?.email?.split('@')[1] ?? '',
        }))
      : mockTenants;
  const sectors = [...new Set(sourceTenants.map((t) => t.sector).filter(Boolean))];
  const statuses = [...new Set(sourceTenants.map((t) => t.status).filter(Boolean))];

  function resolveProfileId(row: Tenant) {
    const byName = accountList.find((a) => a.name.toLowerCase() === row.name.toLowerCase());
    if (byName) return byName.id;
    const byPlan = accountList.find((a) => a.offer.plan === row.plan);
    return byPlan?.id ?? accountList[0]?.id ?? 'TEN-8042';
  }
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  function update(field: keyof typeof filters, value: string) {
    setFilters({ ...filters, [field]: value });
    setPage(1);
  }
  const matches = sourceTenants.filter((row) => {
    const text = [row.name, row.id, row.domain].join(' ').toLowerCase();
    return (
      [search, filters.query].every((term) => text.includes(term.trim().toLowerCase())) &&
      (!filters.plan || row.plan === filters.plan) &&
      (!filters.status || row.status === filters.status) &&
      (!filters.sector || row.sector === filters.sector)
    );
  });
  const pages = Math.ceil(matches.length / size);
  const current = Math.min(page, pages || 1);
  const start = (current - 1) * size;
  const first = Math.max(1, Math.min(current - 2, pages - 4));
  return (
    <section className="panel tenants" aria-labelledby="tenant-heading">
      <div className="table-tools">
        <h2 id="tenant-heading">
          All Tenants <span className="pill blue">{matches.length}</span>
        </h2>
        <label className="admin-search">
          <Icon name="search" />
          <input
            aria-label="Search tenants"
            type="search"
            placeholder="Search tenants..."
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
          />
        </label>
        <Filter
          label="All Plans"
          value={filters.plan}
          options={plans.map((p) => p.name)}
          change={(v) => update('plan', v)}
        />
        <Filter
          label="All Statuses"
          value={filters.status}
          options={statuses}
          change={(v) => update('status', v)}
        />
        <Filter
          label="Filter by Sector"
          value={filters.sector}
          options={sectors}
          change={(v) => update('sector', v)}
        />
        <details className="columns">
          <summary>
            <Icon name="plus" />
            Column view
          </summary>
          <div>
            {columns.map((column) => (
              <label key={column}>
                <input
                  type="checkbox"
                  checked={!hidden.includes(column)}
                  onChange={(e) =>
                    setHidden(
                      e.target.checked
                        ? hidden.filter((name) => name !== column)
                        : [...hidden, column],
                    )
                  }
                />
                {column}
              </label>
            ))}
          </div>
        </details>
      </div>
      <table aria-labelledby="tenant-heading">
        <thead>
          <tr>
            <th>Tenant Name &amp; ID</th>
            {columns
              .filter((c) => !hidden.includes(c))
              .map((c) => (
                <th key={c}>{c}</th>
              ))}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {matches.slice(start, start + size).map((row) => (
            <TenantRow
              key={row.id}
              row={row}
              hidden={hidden}
              targetTenantId={resolveProfileId(row)}
            />
          ))}
        </tbody>
      </table>
      {!matches.length && <p className="empty">No tenants match your search or filters.</p>}
      <div className="table-foot">
        <span aria-live="polite">
          Showing {matches.length ? start + 1 : 0}–{Math.min(start + size, matches.length)} of{' '}
          {matches.length} tenants
        </span>
        <div className="pages">
          <button
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            ‹
          </button>
          {Array.from({ length: Math.min(5, pages) }, (_, i) => first + i).map((n) => (
            <button
              key={n}
              aria-current={n === current ? 'page' : undefined}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
          <button
            aria-label="Next page"
            disabled={current >= pages}
            onClick={() => setPage(current + 1)}
          >
            ›
          </button>
        </div>
        <label className="choice">
          <select
            aria-label="Rows per page"
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[5, 10, 25].map((n) => (
              <option value={n} key={n}>
                Show {n} rows
              </option>
            ))}
          </select>
          <Icon name="down" />
        </label>
      </div>
    </section>
  );
}
