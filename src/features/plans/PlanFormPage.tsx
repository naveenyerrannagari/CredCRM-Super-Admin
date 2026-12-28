import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Icon, type IconName } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import {
  allPlanTypes,
  defaultIconByPlanType,
  planColorOptions,
  planFeatureOptions,
  planIconOptions,
  totalWithGst,
} from './plans.mock';
import type {
  PlanBillingCycle,
  PlanColorTheme,
  PlanStatus,
  PlanType,
  PlanVisibility,
  PricingTier,
} from './plans.types';
import { usePlans } from './usePlans';
import './plan-form.css';

const formatInr = (value: number, decimals = 0) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  });

const seatOptions = [5, 10, 15, 25, 35, 50, 100];
const bureauLimitOptions = [
  'Unlimited',
  '100 reports/mo',
  '250 reports/mo',
  '500 reports/mo',
  '1,000 reports/mo',
  '2,500 reports/mo',
];
const gstRateOptions = [0, 5, 12, 18, 28];

function nextPlanId(existing: PricingTier[]) {
  const maxNum = existing.reduce((max, t) => {
    const n = Number(t.id.replace(/\D/g, ''));
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return 'PLN-' + String(maxNum + 1).padStart(3, '0');
}

function PlanFormBody({
  mode,
  initial,
  existingTiers,
  onSave,
}: {
  mode: 'create' | 'edit';
  initial?: PricingTier;
  existingTiers: PricingTier[];
  onSave: (tier: PricingTier) => void;
}) {
  const navigate = useNavigate();

  const [name, setName] = useState(initial?.name ?? 'Enterprise Plan');
  const [code, setCode] = useState(initial?.id ?? nextPlanId(existingTiers));
  const [type, setType] = useState<PlanType>(initial?.type ?? 'Enterprise');
  const [description, setDescription] = useState(
    initial?.description ??
      'For large lending operations, NBFCs and enterprise teams that need higher usage limits, custom APIs and dedicated support.',
  );
  const [colorTheme, setColorTheme] = useState<PlanColorTheme>(initial?.colorTheme ?? 'indigo');
  const [customColor, setCustomColor] = useState<string>(
    initial?.customColor ??
      planColorOptions.find((c) => c.key === (initial?.colorTheme ?? 'indigo'))?.hex ??
      '#4f46e5',
  );
  const [iconName, setIconName] = useState<IconName>(
    initial?.iconName ?? defaultIconByPlanType[initial?.type ?? 'Enterprise'],
  );
  const [visibility, setVisibility] = useState<PlanVisibility>(initial?.visibility ?? 'public');

  const [basePrice, setBasePrice] = useState(String(initial?.basePrice ?? 2499));
  const [cycle, setCycle] = useState<PlanBillingCycle>(
    initial?.cycle === 'Trial' ? 'Custom' : (initial?.cycle ?? 'Monthly'),
  );
  const [durationDays, setDurationDays] = useState(String(initial?.durationDays ?? 30));
  const [gstApplies, setGstApplies] = useState(initial?.gstApplies ?? true);
  const [gstRate, setGstRate] = useState(initial?.gstRate ?? 18);
  const [includeTrial, setIncludeTrial] = useState(initial?.includeTrial ?? true);
  const [trialDays, setTrialDays] = useState(String(initial?.trialDays ?? 7));

  const [seats, setSeats] = useState(initial?.seats ?? 35);
  const [unlimitedSeats, setUnlimitedSeats] = useState(initial?.unlimitedSeats ?? false);
  const [bureauLimit, setBureauLimit] = useState(initial?.bureauLimit ?? 'Unlimited');
  const [walletMinBalance, setWalletMinBalance] = useState(
    String(initial?.walletMinBalance ?? 500),
  );
  const [features, setFeatures] = useState<string[]>(
    initial?.features ?? planFeatureOptions.map((f) => f.id),
  );
  const [status, setStatus] = useState<PlanStatus>(initial?.status ?? 'Active');
  const [error, setError] = useState('');

  const numericBase = Math.max(0, Number(basePrice) || 0);
  const numericDuration = Math.max(1, Math.round(Number(durationDays) || 30));
  const numericWalletMin = Math.max(0, Number(walletMinBalance) || 0);
  const numericTrialDays = Math.max(1, Math.round(Number(trialDays) || 7));
  const gstAmount = gstApplies ? Number(((numericBase * gstRate) / 100).toFixed(2)) : 0;
  const totalAmount = totalWithGst(numericBase, gstApplies, gstRate);

  const activeColorHex =
    customColor || (planColorOptions.find((c) => c.key === colorTheme)?.hex ?? '#4f46e5');
  const cycleSuffix =
    cycle === 'Monthly' ? 'mo' : cycle === 'Yearly' ? 'yr' : `${numericDuration}d`;
  const cyclePeriodLabel =
    cycle === 'Monthly' ? 'month' : cycle === 'Yearly' ? 'year' : `${numericDuration} days`;

  const selectedFeatureLabels = planFeatureOptions
    .filter((f) => features.includes(f.id))
    .map((f) => f.short);

  function changeCycle(next: PlanBillingCycle) {
    setCycle(next);
    if (next === 'Monthly') setDurationDays('30');
    if (next === 'Yearly') setDurationDays('365');
  }

  function toggleFeature(id: string) {
    setFeatures((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function submitPlan(targetStatus: PlanStatus) {
    if (!name.trim()) {
      setError('Enter a plan name.');
      return;
    }
    if (!code.trim()) {
      setError('Enter a plan code / ID.');
      return;
    }
    setError('');
    const record: PricingTier = {
      id: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      cycle,
      basePrice: numericBase,
      durationDays: numericDuration,
      gstApplies,
      gstRate: gstApplies ? gstRate : 0,
      activeTenants: initial?.activeTenants ?? 0,
      status: targetStatus,
      description: description.trim(),
      colorTheme,
      customColor: activeColorHex,
      iconName,
      visibility,
      includeTrial,
      trialDays: includeTrial ? numericTrialDays : 0,
      seats,
      unlimitedSeats,
      bureauLimit,
      walletMinBalance: numericWalletMin,
      features,
      updatedAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    onSave(record);
    void navigate(paths.plans, { replace: true });
  }

  return (
    <div className="pf">
      <PageHeader
        title={mode === 'create' ? 'Create New Plan' : `Edit Plan · ${initial?.name ?? ''}`}
        backTo={paths.plans}
        backLabel="Back to Plans & Pricing"
        badge={
          mode === 'edit' && initial ? (
            <span className={`pf-status-badge ${initial.status.toLowerCase()}`}>
              {initial.status}
            </span>
          ) : undefined
        }
        subtitle={
          mode === 'edit' && initial
            ? `Plan ID: ${initial.id} · Modify subscription plan details, billing cycle, pricing, GST settings and feature limits.`
            : 'Define plan details, billing cycle, pricing, GST settings and feature limits for CRED CRM subscribers.'
        }
        breadcrumbs={[
          { label: 'Dashboard', to: paths.dashboard },
          { label: 'Plans & Pricing', to: paths.plans },
          { label: mode === 'create' ? 'Create New Plan' : (initial?.id ?? 'Edit Plan') },
        ]}
      />

      {error && (
        <p role="alert" className="pf-error">
          {error}
        </p>
      )}

      <div className="pf-layout">
        {/* Left column: 3 form cards */}
        <div className="pf-col-left">
          {/* 1. Plan Details */}
          <section className="pf-card" aria-labelledby="pf-basic-title">
            <h2 id="pf-basic-title">Plan Details (Basic Information)</h2>

            <div className="pf-grid-3">
              <label>
                <span>Plan Name</span>
                <input
                  type="text"
                  value={name}
                  placeholder="e.g. Enterprise Plan"
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                />
              </label>
              <label>
                <span>Plan Code / ID</span>
                <input
                  type="text"
                  value={code}
                  placeholder="PLN-008"
                  readOnly={mode === 'edit'}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError('');
                  }}
                />
              </label>
              <label>
                <span>Plan Type</span>
                <select
                  value={type}
                  onChange={(e) => {
                    const nextType = e.target.value as PlanType;
                    setType(nextType);
                    setIconName(defaultIconByPlanType[nextType]);
                  }}
                >
                  {allPlanTypes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="pf-block">
              <span>Plan Description</span>
              <textarea
                rows={2}
                value={description}
                placeholder="Describe who this plan is best suited for..."
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="pf-grid-2">
              <div>
                <span className="pf-label">Choose Plan Icon</span>
                <div className="pf-icon-picker" role="radiogroup" aria-label="Plan icon">
                  {planIconOptions.map((option) => (
                    <button
                      key={option.name}
                      type="button"
                      role="radio"
                      aria-checked={iconName === option.name}
                      aria-label={option.label}
                      title={option.label}
                      className="pf-icon-choice"
                      style={
                        iconName === option.name
                          ? {
                              background: activeColorHex,
                              borderColor: activeColorHex,
                              color: '#fff',
                            }
                          : undefined
                      }
                      onClick={() => setIconName(option.name)}
                    >
                      <Icon name={option.name} size={22} />
                    </button>
                  ))}
                </div>
              </div>

              <fieldset className="pf-radios">
                <legend className="pf-label">Visibility</legend>
                <label>
                  <input
                    type="radio"
                    name="visibility"
                    checked={visibility === 'public'}
                    onChange={() => setVisibility('public')}
                  />
                  Publicly Available
                </label>
                <label>
                  <input
                    type="radio"
                    name="visibility"
                    checked={visibility === 'internal'}
                    onChange={() => setVisibility('internal')}
                  />
                  Internal / Invite-only
                </label>
              </fieldset>
            </div>

            <div>
              <span className="pf-label">Plan Color Theme</span>
              <div className="pf-themes" role="group" aria-label="Plan color theme">
                {planColorOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className="pf-theme-pill"
                    aria-pressed={activeColorHex.toLowerCase() === option.hex.toLowerCase()}
                    onClick={() => {
                      setColorTheme(option.key);
                      setCustomColor(option.hex);
                    }}
                  >
                    <i style={{ background: option.hex }} />
                    {option.label}
                  </button>
                ))}
                <label className="pf-color-picker" title="Pick a custom icon color">
                  <input
                    type="color"
                    aria-label="Custom icon color"
                    value={activeColorHex}
                    onChange={(e) => setCustomColor(e.target.value)}
                  />
                  <span>{activeColorHex.toUpperCase()}</span>
                </label>
              </div>
            </div>
          </section>

          {/* 2. Pricing & Billing Settings */}
          <section className="pf-card" aria-labelledby="pf-pricing-title">
            <h2 id="pf-pricing-title">Pricing &amp; Billing Settings</h2>

            <div className="pf-grid-3">
              <label>
                <span>Base Price (₹, monthly or base rate)</span>
                <div className="pf-prefix-input">
                  <span>₹</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label="Base Price"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                  />
                </div>
              </label>

              <div>
                <span className="pf-label">Billing Cycle</span>
                <div className="pf-cycle-cards" role="radiogroup" aria-label="Billing Cycle">
                  {(
                    [
                      ['Monthly', 'Monthly', '30 days'],
                      ['Yearly', 'Yearly', '365 days'],
                      ['Custom', 'Custom', 'Days'],
                    ] as const
                  ).map(([value, label, sub]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={cycle === value}
                      onClick={() => changeCycle(value)}
                    >
                      <strong>{label}</strong>
                      <small>({sub})</small>
                    </button>
                  ))}
                </div>
              </div>

              <label>
                <span>Duration (Days)</span>
                <input
                  type="number"
                  min="1"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                />
              </label>
            </div>

            <div className="pf-grid-3">
              <div>
                <span className="pf-label">GST Applicable?</span>
                <label className="pf-toggle-row">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="GST Applicable"
                    checked={gstApplies}
                    onChange={(e) => setGstApplies(e.target.checked)}
                  />
                  <span>{gstApplies ? 'Yes' : 'No'}</span>
                </label>
              </div>

              <label>
                <span>GST Rate (%)</span>
                <select
                  disabled={!gstApplies}
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                >
                  {gstRateOptions.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}%
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <span className="pf-label">Calculated Total</span>
                <div className="pf-calc-box">
                  <strong>
                    {formatInr(totalAmount, gstApplies ? 2 : 0)} / {cyclePeriodLabel}
                  </strong>
                </div>
                <small className="pf-calc-note">
                  {gstApplies
                    ? `${formatInr(numericBase)} base + ${formatInr(gstAmount, 2)} GST`
                    : 'No GST applied'}
                </small>
              </div>
            </div>

            <div className="pf-trial-row">
              <span className="pf-label">Free Trial Period</span>
              <label className="pf-trial-check">
                <input
                  type="checkbox"
                  checked={includeTrial}
                  onChange={(e) => setIncludeTrial(e.target.checked)}
                />
                Include Free Trial
              </label>
              <input
                type="number"
                min="1"
                aria-label="Trial days"
                disabled={!includeTrial}
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
                className="pf-trial-days"
              />
              <span>days</span>
              <small>No charge during the trial period</small>
            </div>
          </section>

          {/* 3. Usage Limits & Included Features */}
          <section className="pf-card" aria-labelledby="pf-limits-title">
            <h2 id="pf-limits-title">Usage Limits &amp; Included Features</h2>

            <div className="pf-grid-3">
              <div>
                <span className="pf-label">User Seats Included</span>
                <div className="pf-seats-row">
                  <select
                    aria-label="User Seats Included"
                    disabled={unlimitedSeats}
                    value={seats}
                    onChange={(e) => setSeats(Number(e.target.value))}
                  >
                    {seatOptions.map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                  <label className="pf-inline-check">
                    <input
                      type="checkbox"
                      checked={unlimitedSeats}
                      onChange={(e) => setUnlimitedSeats(e.target.checked)}
                    />
                    Unlimited
                  </label>
                </div>
              </div>

              <label>
                <span>Credit Bureau Limit</span>
                <select value={bureauLimit} onChange={(e) => setBureauLimit(e.target.value)}>
                  {bureauLimitOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Wallet Minimum Balance Required (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={walletMinBalance}
                  onChange={(e) => setWalletMinBalance(e.target.value)}
                />
              </label>
            </div>

            <div className="pf-features-grid" role="group" aria-label="Included features">
              {planFeatureOptions.map((feature) => (
                <label key={feature.id} className="pf-feature-check">
                  <input
                    type="checkbox"
                    checked={features.includes(feature.id)}
                    onChange={() => toggleFeature(feature.id)}
                  />
                  <span>{feature.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Right column: Sticky Live Preview + Publish */}
        <aside className="pf-col-right" aria-label="Plan preview and publish settings">
          <div className="pf-card pf-preview-wrap">
            <h2>Plan Card Preview</h2>
            <div className="pf-preview-card">
              <div className="pf-preview-head">
                <span className="pf-preview-icon" style={{ background: activeColorHex }}>
                  <Icon name={iconName} size={18} />
                </span>
                <div>
                  <strong>{name.trim() || 'Untitled Plan'}</strong>
                  <small>{cycle}</small>
                </div>
              </div>

              <div className="pf-preview-price">
                <strong>{formatInr(numericBase)}</strong>
                <span>/ {cycleSuffix}</span>
              </div>
              <small className="pf-preview-gst">
                {gstApplies
                  ? `+ ${gstRate}% GST (${formatInr(totalAmount, 2)} total per ${cyclePeriodLabel})`
                  : 'GST not charged'}
              </small>

              <dl className="pf-preview-meta">
                <div>
                  <dt>Duration</dt>
                  <dd>{numericDuration} days</dd>
                </div>
                <div>
                  <dt>GST</dt>
                  <dd>{gstApplies ? `${gstRate}%` : 'Not charged'}</dd>
                </div>
                <div>
                  <dt>Seats</dt>
                  <dd>{unlimitedSeats ? 'Unlimited' : `${seats} users included`}</dd>
                </div>
                <div>
                  <dt>Credit Bureau Limit</dt>
                  <dd>{bureauLimit}</dd>
                </div>
                <div>
                  <dt>Wallet Min Balance</dt>
                  <dd>{formatInr(numericWalletMin)}</dd>
                </div>
                <div>
                  <dt>Included Features</dt>
                  <dd>
                    {selectedFeatureLabels.length
                      ? selectedFeatureLabels.slice(0, 4).join(' · ')
                      : 'None selected'}
                  </dd>
                </div>
                <div>
                  <dt>Visibility</dt>
                  <dd>
                    {visibility === 'public' ? 'Publicly Available' : 'Internal / Invite-only'}
                  </dd>
                </div>
              </dl>
              <span className="pf-live-pill">Live Preview</span>
            </div>

            <div className="pf-publish">
              <h3>Publish &amp; Save Settings</h3>
              <span className="pf-label">Status</span>
              <fieldset className="pf-status-radios">
                <label>
                  <input
                    type="radio"
                    name="planStatus"
                    checked={status === 'Active'}
                    onChange={() => setStatus('Active')}
                  />
                  Active (Live for subscribers)
                </label>
                <label>
                  <input
                    type="radio"
                    name="planStatus"
                    checked={status === 'Inactive'}
                    onChange={() => setStatus('Inactive')}
                  />
                  Draft / Archived
                </label>
              </fieldset>

              {initial?.updatedAt && (
                <small className="pf-updated">
                  Last updated on {initial.updatedAt} by Super Admin
                </small>
              )}

              <button type="button" className="pf-btn-primary" onClick={() => submitPlan(status)}>
                <Icon name="check" size={15} />
                Save Changes
              </button>
              <button type="button" onClick={() => submitPlan('Inactive')}>
                Save as Draft
              </button>
              <Link className="pf-cancel" to={paths.plans}>
                Cancel
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function PlanFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { planId } = useParams<{ planId: string }>();
  const { data, createTier, updateTier } = usePlans();
  const tiers = data?.tiers ?? [];
  const existing = mode === 'edit' ? tiers.find((t) => t.id === planId) : undefined;

  return (
    <PlanFormBody
      key={mode === 'edit' ? (existing?.id ?? 'edit') : 'create'}
      mode={mode}
      initial={existing}
      existingTiers={tiers}
      onSave={(record) => {
        if (mode === 'edit' && existing) updateTier(existing.id, record);
        else createTier(record);
      }}
    />
  );
}
