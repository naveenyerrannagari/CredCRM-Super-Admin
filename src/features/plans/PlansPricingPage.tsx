import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { editPlanPath, paths } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon, type IconName } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { allPlanTypes, planTypes, totalWithGst } from './plans.mock';
import type { PlanType, PricingTier } from './plans.types';
import { usePlans } from './usePlans';
import './plans.css';

const formatInr = (value: number, decimals = 0) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  });

const planMeta: Record<
  PlanType,
  { title: string; subtitle: string; icon: IconName; tone: string }
> = {
  Free: { title: 'Free Trial', subtitle: '7-day access', icon: 'history', tone: 'blue' },
  Basic: { title: 'Basic Plan', subtitle: 'Monthly or yearly', icon: 'cube', tone: 'indigo' },
  Premium: {
    title: 'Premium Plan',
    subtitle: 'Monthly or yearly',
    icon: 'gem',
    tone: 'purple',
  },
  Professional: {
    title: 'Professional Plan',
    subtitle: 'Monthly or yearly',
    icon: 'shield',
    tone: 'teal',
  },
  Enterprise: {
    title: 'Enterprise Plan',
    subtitle: 'Monthly or yearly',
    icon: 'crown',
    tone: 'indigo',
  },
};

function exportTiersCsv(rows: PricingTier[]) {
  downloadCsv(
    [
      [
        'Plan ID',
        'Plan Name',
        'Plan Type',
        'Billing Cycle',
        'Base Price',
        'Duration (Days)',
        'GST Applies',
        'GST %',
        'Total incl. GST',
        'Active Tenants',
        'Status',
      ],
      ...rows.map((t) => [
        t.id,
        t.name,
        t.type,
        t.cycle,
        t.basePrice,
        t.durationDays,
        t.gstApplies ? 'Yes' : 'No',
        t.gstRate,
        totalWithGst(t.basePrice, t.gstApplies, t.gstRate).toFixed(2),
        t.activeTenants,
        t.status,
      ]),
    ],
    'plans-and-pricing.csv',
  );
}

function TierActionsDialog({
  tier,
  close,
  onToggleStatus,
}: {
  tier: PricingTier;
  close: () => void;
  onToggleStatus: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="pl-dialog" onCancel={close} aria-labelledby="pl-dialog-title">
      <div className="pl-dialog-head">
        <h2 id="pl-dialog-title">
          {tier.name} · {tier.cycle}
        </h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <div className="pl-dialog-actions">
        <Link className="pl-btn-primary pl-link-btn" to={editPlanPath(tier.id)}>
          Edit plan
        </Link>
        <button
          type="button"
          onClick={() => {
            onToggleStatus(tier.id);
            close();
          }}
        >
          {tier.status === 'Active' ? 'Mark inactive' : 'Mark active'}
        </button>
        <button
          type="button"
          onClick={() => {
            exportTiersCsv([tier]);
            close();
          }}
        >
          Export tier CSV
        </button>
      </div>
    </dialog>
  );
}

export default function PlansPricingPage() {
  const navigate = useNavigate();
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data, isLoading, error, refetch, toggleStatus } = usePlans();

  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [cycle, setCycle] = useState<'All' | 'Monthly' | 'Yearly'>('All');
  const [status, setStatus] = useState<string>('');
  const [menuTier, setMenuTier] = useState<PricingTier | null>(null);

  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;

  const tiers = data.tiers;
  const activePlanTypes = new Set(tiers.filter((t) => t.status === 'Active').map((t) => t.type));

  const filtered = tiers.filter((tier) => {
    const haystack = [tier.id, tier.name, tier.type, tier.cycle].join(' ').toLowerCase();
    return (
      [globalSearch, query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!selectedType || tier.type === selectedType) &&
      (cycle === 'All' || tier.cycle === cycle) &&
      (!status || tier.status === status)
    );
  });

  function reset() {
    setQuery('');
    setSelectedType('');
    setCycle('All');
    setStatus('');
  }

  return (
    <div className="pl">
      <PageHeader
        title="Plans & Pricing"
        backTo={paths.dashboard}
        backLabel="Back to Dashboard"
        subtitle={`${activePlanTypes.size} active plans · ${tiers.length} pricing tiers`}
        breadcrumbs={[{ label: 'Dashboard', to: paths.dashboard }, { label: 'Plans & Pricing' }]}
        actions={
          <div className="pl-header-actions">
            <button
              type="button"
              className="pl-btn-primary"
              onClick={() => void navigate(paths.newPlan)}
            >
              <Icon name="plus" size={16} />
              Create New Plan
            </button>
            <button type="button" onClick={() => exportTiersCsv(filtered)}>
              <Icon name="download" size={16} />
              Export Pricing
            </button>
          </div>
        }
      />

      <p className="pl-lead">
        Manage subscription plans, billing cycles and GST settings for CRED CRM.
      </p>

      {/* 4 Plan Summary Cards */}
      <div className="pl-cards" aria-label="Plan summaries">
        {planTypes.map((type) => {
          const meta = planMeta[type];
          const group = tiers.filter((t) => t.type === type);
          const monthly = group.find((t) => t.cycle === 'Monthly');
          const yearly = group.find((t) => t.cycle === 'Yearly');
          const trial = group.find((t) => t.cycle === 'Trial');
          const tenants = group.reduce((sum, t) => sum + t.activeTenants, 0);
          const hasGst = group.some((t) => t.gstApplies);
          const isSelected = selectedType === type;
          const primaryTier = monthly ?? trial ?? yearly;

          return (
            <article
              key={type}
              className={`pl-card pl-summary ${isSelected ? 'is-selected' : ''}`}
              onClick={() => setSelectedType(isSelected ? '' : type)}
            >
              <div className="pl-summary-head">
                <button
                  type="button"
                  className="pl-summary-filter"
                  aria-pressed={isSelected}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedType(isSelected ? '' : type);
                  }}
                >
                  <span
                    className={`pl-summary-icon ${meta.tone}`}
                    style={
                      primaryTier?.customColor ? { background: primaryTier.customColor } : undefined
                    }
                  >
                    <Icon name={primaryTier?.iconName ?? meta.icon} size={18} />
                  </span>
                  <span>
                    <strong>{meta.title}</strong>
                    <small>{meta.subtitle}</small>
                  </span>
                </button>
                {primaryTier && (
                  <Link
                    className="pl-summary-edit"
                    to={editPlanPath(primaryTier.id)}
                    aria-label={`Edit ${meta.title}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Edit
                  </Link>
                )}
              </div>

              <div className="pl-summary-price">
                {trial ? (
                  <strong>{formatInr(trial.basePrice)}</strong>
                ) : (
                  <>
                    <strong>{formatInr(monthly?.basePrice ?? 0)}</strong>
                    <span>/ mo{yearly ? ` or ${formatInr(yearly.basePrice)} / yr` : ''}</span>
                  </>
                )}
              </div>

              <dl className="pl-summary-meta">
                <div>
                  <dt>Duration</dt>
                  <dd>
                    {trial
                      ? `${trial.durationDays} days`
                      : `${monthly?.durationDays ?? 30} / ${yearly?.durationDays ?? 365} days`}
                  </dd>
                </div>
                <div>
                  <dt>GST</dt>
                  <dd>{hasGst ? '18%' : 'Not charged'}</dd>
                </div>
                {/* <div>
                  <dt>Active tenants</dt>
                  <dd>{tenants}</dd>
                </div> */}
              </dl>
            </article>
          );
        })}
      </div>

      {/* Pricing Tiers Table Card */}
      <section className="pl-card pl-table-card" aria-labelledby="pl-table-heading">
        <div className="pl-table-head">
          <h2 id="pl-table-heading">
            Subscription plans &amp; tiers <span className="pl-count-badge">{filtered.length}</span>
          </h2>

          <div className="pl-tools">
            <label className="pl-search">
              <Icon name="search" size={15} />
              <input
                type="search"
                aria-label="Search tiers"
                placeholder="Search tiers..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <select
              aria-label="Plan type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">Plan type</option>
              {allPlanTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <div className="pl-cycle-group" role="group" aria-label="Billing cycle filter">
              {(['All', 'Monthly', 'Yearly'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={cycle === item}
                  onClick={() => setCycle(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <button type="button" onClick={reset}>
              Reset
            </button>
          </div>
        </div>

        {filtered.length ? (
          <div className="pl-table-wrap">
            <table aria-label="Subscription plans and tiers">
              <thead>
                <tr>
                  <th>Plan / ID</th>
                  <th>Cycle &amp; Duration</th>
                  <th>Base Price</th>
                  <th>GST</th>
                  <th>Total (incl. GST)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tier) => {
                  const total = totalWithGst(tier.basePrice, tier.gstApplies, tier.gstRate);
                  return (
                    <tr key={tier.id}>
                      <td>
                        <div className="pl-plan-cell">
                          <strong>{tier.name}</strong>
                          <span className="pl-id-chip">{tier.id}</span>
                        </div>
                      </td>
                      <td>
                        <div className="pl-cycle-cell">
                          <span className={`pl-cycle-pill ${tier.cycle.toLowerCase()}`}>
                            {tier.cycle}
                          </span>
                          <small className="pl-muted">{tier.durationDays} days</small>
                        </div>
                      </td>
                      <td className="pl-base-price">{formatInr(tier.basePrice)}</td>
                      <td>
                        <span className={`pl-gst-pill ${tier.gstApplies ? 'yes' : 'no'}`}>
                          {tier.gstApplies ? `${tier.gstRate}% GST` : 'No GST'}
                        </span>
                      </td>
                      <td>
                        <strong className="pl-total-price">
                          {formatInr(total, tier.gstApplies ? 2 : 0)}
                        </strong>
                      </td>
                      <td>
                        <span className={`pl-status ${tier.status.toLowerCase()}`}>
                          {tier.status}
                        </span>
                      </td>
                      <td>
                        <div className="pl-row-actions">
                          <Link className="pl-edit-link" to={editPlanPath(tier.id)}>
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="pl-more-btn"
                            aria-label={`More actions for ${tier.name} ${tier.cycle}`}
                            onClick={() => setMenuTier(tier)}
                          >
                            <Icon name="more" size={16} />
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
          <p className="pl-empty">No pricing tiers match your search or filters.</p>
        )}

        <div className="pl-foot">
          <div>
            <span>
              Showing {filtered.length ? 1 : 0}–{filtered.length} of {filtered.length} pricing tiers
            </span>
            <small>Prices are in INR. Paid plan totals include 18% GST on the base price.</small>
          </div>
          <div className="pl-pages" aria-label="Pagination">
            <button type="button" disabled aria-label="Previous page">
              ‹
            </button>
            <button type="button" aria-current="page">
              1
            </button>
            <button type="button" disabled aria-label="Next page">
              ›
            </button>
          </div>
        </div>
      </section>

      {menuTier && (
        <TierActionsDialog
          tier={menuTier}
          close={() => setMenuTier(null)}
          onToggleStatus={toggleStatus}
        />
      )}
    </div>
  );
}
