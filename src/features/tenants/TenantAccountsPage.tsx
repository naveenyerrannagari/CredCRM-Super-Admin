import { paths } from '../../app/paths';
import { env } from '../../config/env';
import { useTenantAccounts } from './useTenantAccounts';
import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { z } from 'zod';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { downloadCsv } from '../../shared/downloadCsv';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { accountStatuses, plans, owners, remarks, type Account } from './tenants.mock';
import { AccountList, AccountGrid } from './AccountViews';
import { AccountDialog, type DialogState } from './AccountDialog';
import './tenants.css';

const pageSize = 10;
const fields = [
  { key: 'status', label: 'All tenants', options: accountStatuses },
  { key: 'plan', label: 'All plans', options: plans },
  { key: 'cycle', label: 'Billing cycle', options: ['Monthly', 'Yearly', '7 days'] },
  { key: 'remark', label: 'All remarks', options: remarks },
  { key: 'owner', label: 'Assigned to', options: owners },
] as const;
const filtersSchema = z.object({
  status: z.string(),
  plan: z.string(),
  cycle: z.string(),
  remark: z.string(),
  owner: z.string(),
  query: z.string(),
});
const defaults = { status: 'Active', plan: '', cycle: '', remark: '', owner: '', query: '' };
function exportAccounts(rows: Account[]) {
  downloadCsv(
    [
      [
        'Tenant ID',
        'Name',
        'Status',
        'Remark',
        'Plan',
        'Cycle',
        'Amount incl. GST',
        'Seats used',
        'Total seats',
        'Wallet',
        'Assigned to',
      ],
      ...rows.map((r) => [
        r.id,
        r.name,
        r.status,
        r.remark,
        r.offer.plan,
        r.offer.cycle,
        (r.offer.base + r.offer.tax).toFixed(2),
        r.used,
        r.seats,
        r.wallet,
        r.owner,
      ]),
    ],
    'tenant-accounts.csv',
  );
}
function Pagination({ page, total, go }: { page: number; total: number; go: (n: number) => void }) {
  const last = Math.ceil(total / pageSize);
  return (
    <div className="ta-box ta-foot">
      <span aria-live="polite">
        Showing {(page - 1) * pageSize + 1}–{Math.min(total, page * pageSize)} of {total} tenants
      </span>
      <div>
        <button aria-label="First page" disabled={page === 1} onClick={() => go(1)}>
          «
        </button>
        <button aria-label="Previous page" disabled={page === 1} onClick={() => go(page - 1)}>
          ‹
        </button>
        {Array.from({ length: last }, (_, i) => (
          <button
            key={i}
            aria-current={page === i + 1 ? 'page' : undefined}
            onClick={() => go(i + 1)}
          >
            {i + 1}
          </button>
        ))}
        <button aria-label="Next page" disabled={page === last} onClick={() => go(page + 1)}>
          ›
        </button>
        <button aria-label="Last page" disabled={page === last} onClick={() => go(last)}>
          »
        </button>
      </div>
      <span>
        Page {page} of {last} · {pageSize} per page
      </span>
    </div>
  );
}
export default function TenantAccountsPage() {
  const { search, setSearch } = useOutletContext<{
    search: string;
    setSearch: (v: string) => void;
  }>();
  const { key, state } = useLocation();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch, update } = useTenantAccounts();
  const [created, setCreated] = useState<
    { id: string; name: string; status: Account['status'] } | undefined
  >(
    () =>
      (state?.createdTenant as
        { id: string; name: string; status: Account['status'] } | undefined) ??
      data.find((row) => row.id === state?.createdId),
  );
  const [updated, setUpdated] = useState(() => data.find((row) => row.id === state?.updatedId));
  const [apiNotice, setApiNotice] = useState('');
  useEffect(() => {
    if (!apiNotice) return;
    const timer = setTimeout(() => setApiNotice(''), 5500);
    return () => clearTimeout(timer);
  }, [apiNotice]);
  useEffect(() => {
    if (state?.createdId || state?.createdTenant || state?.updatedId) {
      void navigate(paths.tenants, { replace: true, state: null });
    }
  }, [state, navigate]);
  useEffect(() => {
    if (!created) return;
    const timer = setTimeout(() => setCreated(undefined), 5500);
    return () => clearTimeout(timer);
  }, [created]);
  useEffect(() => {
    if (!updated) return;
    const timer = setTimeout(() => setUpdated(undefined), 5500);
    return () => clearTimeout(timer);
  }, [updated]);
  // A new sidebar navigation always starts in list view, including a repeat click on Tenants.
  const [gridKey, setGridKey] = useState<string | null>(null);
  const grid = gridKey === key;

  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [filters, setFilters] = useState(() =>
    created && created.status !== 'Active' ? { ...defaults, status: '' } : defaults,
  );
  const { register, handleSubmit, reset, getValues } = useValidatedForm(filtersSchema, filters);
  const matches = data.filter((r) => {
    const text = (r.name + ' ' + r.id).toLowerCase();
    return (
      [search, filters.query].every((term) => text.includes(term.trim().toLowerCase())) &&
      fields.every(
        ({ key }) =>
          !filters[key] ||
          filters[key] === (key === 'plan' || key === 'cycle' ? r.offer[key] : r[key]),
      )
    );
  });
  const current = Math.min(page, Math.ceil(matches.length / pageSize) || 1);
  const rows = matches.slice((current - 1) * pageSize, current * pageSize);
  const chosen = matches.filter((r) => selected.includes(r.id));
  function toggle(items: Account[]) {
    const ids = items.map((r) => r.id);
    setSelected((prev) =>
      ids.every((id) => prev.includes(id))
        ? prev.filter((id) => !ids.includes(id))
        : [...new Set([...prev, ...ids])],
    );
  }
  function apply(values: typeof defaults) {
    setFilters(values);
    setPage(1);
    setSelected([]);
  }
  function clear() {
    reset(defaults);
    setSearch('');
    apply(defaults);
  }
  function save(values: Omit<Account, 'id'>) {
    if (env.VITE_DATA_SOURCE === 'api') {
      setDialog(null);
      setApiNotice(
        'Updating tenant accounts is not available yet (PUT/PATCH /tenants/{id} API is missing).',
      );
      return;
    }
    if (dialog) update(dialog.account.id, values);
    setDialog(null);
  }
  function updateStatus(row: Account, status: Account['status']) {
    if (env.VITE_DATA_SOURCE === 'api') {
      setApiNotice(
        'Updating tenant status is not available yet (PATCH /tenants/{id} API is missing).',
      );
      return;
    }
    const { id, ...rest } = row;
    update(id, { ...rest, status });
  }
  const View = grid ? AccountGrid : AccountList;
  if (isLoading) return <Loading />;
  if (error) return <Failure error={error} retry={() => void refetch()} />;
  return (
    <div className="ta">
      {created && (
        <div className="ta-created" role="status">
          <Icon name="active" size={24} />
          <div>
            <strong>Tenant Account is Created</strong>
            <small>
              {created.name} · {created.id}
            </small>
          </div>
          <button aria-label="Dismiss notification" onClick={() => setCreated(undefined)}>
            ×
          </button>
        </div>
      )}
      {apiNotice && (
        <div className="ta-created" role="alert">
          <Icon name="info" size={20} />
          <div>
            <strong>Action unavailable</strong>
            <small>{apiNotice}</small>
          </div>
          <button aria-label="Dismiss notification" onClick={() => setApiNotice('')}>
            ×
          </button>
        </div>
      )}
      {updated && (
        <div className="ta-created" role="status">
          <Icon name="active" size={24} />
          <div>
            <strong>Tenant Account is Updated</strong>
            <small>
              {updated.name} · {updated.id}
            </small>
          </div>
          <button aria-label="Dismiss notification" onClick={() => setUpdated(undefined)}>
            ×
          </button>
        </div>
      )}
      <PageHeader
        title="Tenant Accounts"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        badge={<span className="ta-count-badge">{data.length} tenants</span>}
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Tenants' }]}
        actions={
          <div className="ta-header-actions">
            <div className="ta-switch" role="group" aria-label="Tenant view">
              <button aria-pressed={!grid} onClick={() => setGridKey(null)}>
                List View
              </button>
              <button aria-pressed={grid} onClick={() => setGridKey(key)}>
                Grid View
              </button>
            </div>
            <button
              className="ta-primary"
              onClick={() => {
                setSearch('');
                void navigate(paths.addTenant);
              }}
            >
              <Icon name="plus" /> Add New Tenant
            </button>
            <button onClick={() => exportAccounts(chosen.length ? chosen : matches)}>
              <Icon name="download" />
              Export CSV{chosen.length ? ' (' + chosen.length + ')' : ''}
            </button>
          </div>
        }
      />
      <div className="ta-box ta-totals">
        <div>
          All tenants <b>{data.length}</b>
        </div>
        {plans.map((plan) => (
          <div key={plan} data-plan={plan}>
            <i />
            {plan === 'Free Trial' ? '7-day ' : ''}
            {plan}
            <b>{data.filter((r) => r.offer.plan === plan).length}</b>
          </div>
        ))}
      </div>
      <form className="ta-box ta-filters" onSubmit={handleSubmit(apply)}>
        <label className="admin-search">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Search name or ID"
            placeholder="Search name or ID"
            {...register('query', {
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                apply({ ...getValues(), query: e.target.value }),
            })}
          />
        </label>
        {fields.map(({ key, label, options }) => (
          <label key={key}>
            <select
              aria-label={label}
              {...register(key, {
                onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                  apply({ ...getValues(), [key]: e.target.value }),
              })}
            >
              <option value="">{label}</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                  {key === 'status' ? ' tenants' : ''}
                </option>
              ))}
            </select>
            <Icon name="down" />
          </label>
        ))}
        <button className="ta-primary">Apply</button>
        <button type="button" onClick={clear}>
          Reset
        </button>
      </form>
      {matches.length ? (
        <div className={grid ? 'ta-results' : 'ta-results ta-list'}>
          <View
            rows={rows}
            selected={selected}
            toggle={toggle}
            open={setDialog}
            onStatusChange={updateStatus}
            exportRow={(row) => exportAccounts([row])}
          />
          <Pagination page={current} total={matches.length} go={setPage} />
        </div>
      ) : (
        <div role="status" className="ta-box ta-empty">
          {data.length ? (
            <>
              No tenants match your filters. <button onClick={clear}>Reset filters</button>
            </>
          ) : (
            'No tenant accounts found yet.'
          )}
        </div>
      )}
      {dialog && (
        <AccountDialog
          state={dialog}
          close={() => setDialog(null)}
          save={save}
          selected={selected.includes(dialog.account.id)}
          toggle={(row) => toggle([row])}
          exportRow={(row) => exportAccounts([row])}
        />
      )}
    </div>
  );
}
