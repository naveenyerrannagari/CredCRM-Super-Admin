import { useState, type DragEvent } from 'react';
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

const gstRateOptions = [0, 5, 12, 18, 28];

const wizardSteps = [
  {
    id: 0,
    label: 'Plan Details',
    title: 'Plan Details (Basic Information)',
    subtitle: 'Set the plan name, code, type, icon, color theme and visibility.',
  },
  {
    id: 1,
    label: 'Pricing & Billing',
    title: 'Pricing & Billing Settings',
    subtitle: 'Configure base price, billing cycle, GST and free trial.',
  },
  {
    id: 2,
    label: 'Features',
    title: 'Included Features',
    subtitle: 'Drag features between tables, search, or select multiple to include them.',
  },
  {
    id: 3,
    label: 'Review & Create',
    title: 'Plan Card Preview & Create',
    subtitle: 'Review all details below and create your plan. You can publish it after creation.',
  },
] as const;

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

  const isCreate = mode === 'create';
  const [name, setName] = useState(initial?.name ?? (isCreate ? '' : 'Enterprise Plan'));
  const [code, setCode] = useState(initial?.id ?? nextPlanId(existingTiers));
  const [type, setType] = useState<PlanType>(initial?.type ?? 'Enterprise');
  const [description, setDescription] = useState(initial?.description ?? '');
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

  const [basePrice, setBasePrice] = useState(
    initial?.basePrice !== undefined ? String(initial.basePrice) : '',
  );
  const [cycle, setCycle] = useState<PlanBillingCycle>(
    initial?.cycle === 'Trial' ? 'Custom' : (initial?.cycle ?? 'Monthly'),
  );
  const [durationDays, setDurationDays] = useState(
    initial?.durationDays !== undefined ? String(initial.durationDays) : '30',
  );
  const [gstApplies, setGstApplies] = useState(initial?.gstApplies ?? true);
  const [gstRate, setGstRate] = useState(initial?.gstRate ?? 18);
  const [includeTrial, setIncludeTrial] = useState(initial?.includeTrial ?? false);
  const [trialDays, setTrialDays] = useState(
    initial?.trialDays !== undefined ? String(initial.trialDays) : '7',
  );

  const [features, setFeatures] = useState<string[]>(initial?.features ?? []);
  const [availableQuery, setAvailableQuery] = useState('');
  const [selectedQuery, setSelectedQuery] = useState('');
  const [checkedAvailableIds, setCheckedAvailableIds] = useState<string[]>([]);
  const [checkedSelectedIds, setCheckedSelectedIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<'available' | 'selected' | null>(null);
  const [status, setStatus] = useState<PlanStatus>(initial?.status ?? 'Active');
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const currentStep = wizardSteps[step]!;

  function validateStep(targetStep: number): string | null {
    if (targetStep === 0) {
      if (!name.trim()) return 'Enter a plan name.';
      if (!code.trim()) return 'Enter a plan code / ID.';
      if (!description.trim()) return 'Enter a plan description.';
    }
    if (targetStep === 1) {
      if (!basePrice.trim() || Number.isNaN(Number(basePrice)) || Number(basePrice) < 0) {
        return 'Enter a valid non-negative base price.';
      }
      if (!durationDays.trim() || Number(durationDays) < 1) {
        return 'Enter a valid duration of at least 1 day.';
      }
      if (includeTrial && (!trialDays.trim() || Number(trialDays) < 1)) {
        return 'Enter a valid free trial period of at least 1 day.';
      }
    }
    if (targetStep === 2) {
      if (!features.length) {
        return 'Select at least one included feature.';
      }
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((prev) => Math.min(prev + 1, wizardSteps.length - 1));
    document.documentElement.scrollTo?.(0, 0);
  }

  function goToStep(target: number) {
    if (target <= step) {
      setError('');
      setStep(target);
      return;
    }
    for (let s = step; s < target; s += 1) {
      const err = validateStep(s);
      if (err) {
        setError(err);
        return;
      }
    }
    setError('');
    setStep(target);
  }

  function goBack() {
    setError('');
    setStep((prev) => Math.max(prev - 1, 0));
    document.documentElement.scrollTo?.(0, 0);
  }

  const numericBase = Math.max(0, Number(basePrice) || 0);
  const numericDuration = Math.max(1, Math.round(Number(durationDays) || 30));
  const numericTrialDays = Math.max(1, Math.round(Number(trialDays) || 7));
  const gstAmount = gstApplies ? Number(((numericBase * gstRate) / 100).toFixed(2)) : 0;
  const totalAmount = totalWithGst(numericBase, gstApplies, gstRate);

  const activeColorHex =
    customColor || (planColorOptions.find((c) => c.key === colorTheme)?.hex ?? '#4f46e5');
  const cycleSuffix =
    cycle === 'Monthly' ? 'mo' : cycle === 'Yearly' ? 'yr' : `${numericDuration}d`;
  const cyclePeriodLabel =
    cycle === 'Monthly' ? 'month' : cycle === 'Yearly' ? 'year' : `${numericDuration} days`;

  const availableFeatureOptions = planFeatureOptions.filter((f) => !features.includes(f.id));
  const selectedFeatureOptions = planFeatureOptions.filter((f) => features.includes(f.id));
  const normalizedAvailableQuery = availableQuery.trim().toLowerCase();
  const normalizedSelectedQuery = selectedQuery.trim().toLowerCase();
  const filteredAvailableOptions = normalizedAvailableQuery
    ? availableFeatureOptions.filter(
        (f) =>
          f.label.toLowerCase().includes(normalizedAvailableQuery) ||
          f.short.toLowerCase().includes(normalizedAvailableQuery),
      )
    : availableFeatureOptions;
  const filteredSelectedOptions = normalizedSelectedQuery
    ? selectedFeatureOptions.filter(
        (f) =>
          f.label.toLowerCase().includes(normalizedSelectedQuery) ||
          f.short.toLowerCase().includes(normalizedSelectedQuery),
      )
    : selectedFeatureOptions;
  const selectedFeatureLabels = selectedFeatureOptions.map((f) => f.short);
  const validCheckedAvailable: string[] = availableFeatureOptions
    .filter((f) => checkedAvailableIds.includes(f.id))
    .map((f) => f.id);
  const validCheckedSelected: string[] = selectedFeatureOptions
    .filter((f) => checkedSelectedIds.includes(f.id))
    .map((f) => f.id);
  const allVisibleAvailableChecked =
    filteredAvailableOptions.length > 0 &&
    filteredAvailableOptions.every((f) => validCheckedAvailable.includes(f.id));
  const allVisibleSelectedChecked =
    filteredSelectedOptions.length > 0 &&
    filteredSelectedOptions.every((f) => validCheckedSelected.includes(f.id));

  function changeCycle(next: PlanBillingCycle) {
    setCycle(next);
    if (next === 'Monthly') setDurationDays('30');
    if (next === 'Yearly') setDurationDays('365');
  }

  function addFeature(id: string) {
    setFeatures((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setCheckedAvailableIds((prev) => prev.filter((item) => item !== id));
    setError('');
  }

  function removeFeature(id: string) {
    setFeatures((prev) => prev.filter((item) => item !== id));
    setCheckedSelectedIds((prev) => prev.filter((item) => item !== id));
  }

  function toggleCheckAvailable(id: string) {
    setCheckedAvailableIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleCheckAllAvailable() {
    const visibleIds: string[] = filteredAvailableOptions.map((f) => f.id);
    if (allVisibleAvailableChecked) {
      setCheckedAvailableIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedAvailableIds((prev) => [...prev, ...visibleIds.filter((id) => !prev.includes(id))]);
    }
  }

  function toggleCheckSelected(id: string) {
    setCheckedSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleCheckAllSelected() {
    const visibleIds: string[] = filteredSelectedOptions.map((f) => f.id);
    if (allVisibleSelectedChecked) {
      setCheckedSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedSelectedIds((prev) => [...prev, ...visibleIds.filter((id) => !prev.includes(id))]);
    }
  }

  function addCheckedFeatures() {
    if (!validCheckedAvailable.length) return;
    setFeatures((prev) => [...prev, ...validCheckedAvailable.filter((id) => !prev.includes(id))]);
    setCheckedAvailableIds([]);
    setError('');
  }

  function removeCheckedFeatures() {
    if (!validCheckedSelected.length) return;
    setFeatures((prev) => prev.filter((id) => !validCheckedSelected.includes(id)));
    setCheckedSelectedIds([]);
  }

  function addAllFeatures() {
    const idsToAdd: string[] = filteredAvailableOptions.map((f) => f.id);
    setFeatures((prev) => [...prev, ...idsToAdd.filter((id) => !prev.includes(id))]);
    setCheckedAvailableIds((prev) => prev.filter((id) => !idsToAdd.includes(id)));
    setError('');
  }

  function clearAllFeatures() {
    setFeatures([]);
    setCheckedSelectedIds([]);
  }

  function handleDragStart(e: DragEvent<HTMLTableRowElement>, id: string) {
    setDraggingId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragTarget(null);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, target: 'available' | 'selected') {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragTarget !== target) setDragTarget(target);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>, target: 'available' | 'selected') {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragTarget === target) {
      setDragTarget(null);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, target: 'available' | 'selected') {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    if (id) {
      if (target === 'selected') {
        if (validCheckedAvailable.includes(id) && validCheckedAvailable.length > 1) {
          addCheckedFeatures();
        } else {
          addFeature(id);
        }
      } else if (validCheckedSelected.includes(id) && validCheckedSelected.length > 1) {
        removeCheckedFeatures();
      } else {
        removeFeature(id);
      }
    }
    setDraggingId(null);
    setDragTarget(null);
  }

  function submitPlan(targetStatus: PlanStatus) {
    for (let s = 0; s < 3; s += 1) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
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
      seats: initial?.seats ?? 0,
      unlimitedSeats: initial?.unlimitedSeats ?? false,
      bureauLimit: initial?.bureauLimit ?? 'Unlimited',
      walletMinBalance: initial?.walletMinBalance ?? 0,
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

      <section className="pf-card pf-wizard-card">
        <nav className="pf-stepper" aria-label="Plan creation steps">
          {wizardSteps.map((item, idx) => {
            const state = idx < step ? 'done' : idx === step ? 'active' : 'upcoming';
            return (
              <button
                key={item.id}
                type="button"
                className={`pf-step ${state}`}
                aria-current={idx === step ? 'step' : undefined}
                onClick={() => goToStep(idx)}
              >
                <span className="pf-step-num">
                  {idx < step ? <Icon name="check" size={14} /> : idx + 1}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pf-step-head">
          <h2>{currentStep.title}</h2>
          <p>{currentStep.subtitle}</p>
        </div>

        <div className={step < 3 ? 'pf-stage-layout' : 'pf-step-body pf-final-grid'}>
          <div className="pf-stage-form">
            {/* Step 1: Plan Details */}
            <div hidden={step !== 0} className="pf-step-inner" aria-labelledby="pf-basic-title">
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
            </div>

            {/* Step 2: Pricing & Billing Settings */}
            <div hidden={step !== 1} className="pf-step-inner" aria-labelledby="pf-pricing-title">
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
            </div>

            {/* Step 3: Included Features */}
            <div hidden={step !== 2} className="pf-step-inner" aria-labelledby="pf-limits-title">
              <div className="pf-dnd-section" role="group" aria-label="Included features">
                <div className="pf-dnd-grid">
                  {/* Available Features Table */}
                  <div
                    className={`pf-dnd-panel ${dragTarget === 'available' ? 'is-over' : ''}`}
                    onDragOver={(e) => handleDragOver(e, 'available')}
                    onDragLeave={(e) => handleDragLeave(e, 'available')}
                    onDrop={(e) => handleDrop(e, 'available')}
                  >
                    <div className="pf-dnd-head">
                      <div className="pf-dnd-title">
                        <strong>Available Features</strong>
                        <span className="pf-dnd-count">{filteredAvailableOptions.length}</span>
                      </div>
                      {validCheckedAvailable.length > 0 ? (
                        <button
                          type="button"
                          className="pf-dnd-bulk pf-dnd-bulk-primary"
                          onClick={addCheckedFeatures}
                        >
                          Add selected ({validCheckedAvailable.length}) →
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="pf-dnd-bulk"
                          disabled={!filteredAvailableOptions.length}
                          onClick={addAllFeatures}
                        >
                          {normalizedAvailableQuery ? 'Add matching →' : 'Add all →'}
                        </button>
                      )}
                    </div>

                    <div className="pf-dnd-search">
                      <Icon name="search" size={14} />
                      <input
                        type="search"
                        value={availableQuery}
                        placeholder="Search available features..."
                        aria-label="Search available features"
                        onChange={(e) => setAvailableQuery(e.target.value)}
                      />
                      {availableQuery && (
                        <button
                          type="button"
                          className="pf-dnd-search-clear"
                          aria-label="Clear available features search"
                          onClick={() => setAvailableQuery('')}
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="pf-dnd-scroll">
                      {filteredAvailableOptions.length ? (
                        <table className="pf-dnd-table">
                          <thead>
                            <tr>
                              <th className="pf-dnd-col-check">
                                <input
                                  type="checkbox"
                                  checked={allVisibleAvailableChecked}
                                  aria-label="Select all available features"
                                  onChange={toggleCheckAllAvailable}
                                />
                              </th>
                              <th className="pf-dnd-col-grip" aria-label="Drag" />
                              <th>Feature Name</th>
                              <th className="pf-dnd-col-act">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredAvailableOptions.map((feature) => {
                              const isChecked = validCheckedAvailable.includes(feature.id);
                              return (
                                <tr
                                  key={feature.id}
                                  draggable
                                  className={`pf-dnd-row ${isChecked ? 'is-checked' : ''} ${
                                    draggingId === feature.id ? 'is-dragging' : ''
                                  }`}
                                  onDragStart={(e) => handleDragStart(e, feature.id)}
                                  onDragEnd={handleDragEnd}
                                >
                                  <td className="pf-dnd-col-check">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      aria-label={`Select ${feature.label}`}
                                      onChange={() => toggleCheckAvailable(feature.id)}
                                    />
                                  </td>
                                  <td className="pf-dnd-col-grip">
                                    <span className="pf-dnd-grip" title="Drag to Selected Features">
                                      ⋮⋮
                                    </span>
                                  </td>
                                  <td className="pf-dnd-name">{feature.label}</td>
                                  <td className="pf-dnd-col-act">
                                    <button
                                      type="button"
                                      className="pf-dnd-btn pf-dnd-btn-add"
                                      aria-label={`Add ${feature.label}`}
                                      onClick={() => addFeature(feature.id)}
                                    >
                                      + Add
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : availableFeatureOptions.length ? (
                        <div className="pf-dnd-empty">
                          <strong>No matching features</strong>
                          <span>
                            No available features match &ldquo;{availableQuery.trim()}&rdquo;.
                          </span>
                          <button
                            type="button"
                            className="pf-dnd-empty-reset"
                            onClick={() => setAvailableQuery('')}
                          >
                            Clear search
                          </button>
                        </div>
                      ) : (
                        <div className="pf-dnd-empty">
                          <strong>All features selected</strong>
                          <span>Drag a feature back here to remove it from this plan.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Center Direction Indicator */}
                  <div className="pf-dnd-divider" aria-hidden="true">
                    <span>⇄</span>
                  </div>

                  {/* Selected Features Table */}
                  <div
                    className={`pf-dnd-panel pf-dnd-panel-selected ${
                      dragTarget === 'selected' ? 'is-over' : ''
                    }`}
                    onDragOver={(e) => handleDragOver(e, 'selected')}
                    onDragLeave={(e) => handleDragLeave(e, 'selected')}
                    onDrop={(e) => handleDrop(e, 'selected')}
                  >
                    <div className="pf-dnd-head">
                      <div className="pf-dnd-title">
                        <strong>Selected Features</strong>
                        <span className="pf-dnd-count is-selected">
                          {selectedFeatureOptions.length}
                        </span>
                      </div>
                      {validCheckedSelected.length > 0 ? (
                        <button
                          type="button"
                          className="pf-dnd-bulk pf-dnd-bulk-danger"
                          onClick={removeCheckedFeatures}
                        >
                          Remove selected ({validCheckedSelected.length})
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="pf-dnd-bulk pf-dnd-bulk-clear"
                          disabled={!selectedFeatureOptions.length}
                          onClick={clearAllFeatures}
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    <div className="pf-dnd-search">
                      <Icon name="search" size={14} />
                      <input
                        type="search"
                        value={selectedQuery}
                        placeholder="Search selected features..."
                        aria-label="Search selected features"
                        onChange={(e) => setSelectedQuery(e.target.value)}
                      />
                      {selectedQuery && (
                        <button
                          type="button"
                          className="pf-dnd-search-clear"
                          aria-label="Clear selected features search"
                          onClick={() => setSelectedQuery('')}
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="pf-dnd-scroll">
                      {filteredSelectedOptions.length ? (
                        <table className="pf-dnd-table">
                          <thead>
                            <tr>
                              <th className="pf-dnd-col-check">
                                <input
                                  type="checkbox"
                                  checked={allVisibleSelectedChecked}
                                  aria-label="Select all selected features"
                                  onChange={toggleCheckAllSelected}
                                />
                              </th>
                              <th className="pf-dnd-col-grip" aria-label="Drag" />
                              <th>Feature Name</th>
                              <th className="pf-dnd-col-act">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSelectedOptions.map((feature) => {
                              const isChecked = validCheckedSelected.includes(feature.id);
                              return (
                                <tr
                                  key={feature.id}
                                  draggable
                                  className={`pf-dnd-row is-selected ${
                                    isChecked ? 'is-checked-remove' : ''
                                  } ${draggingId === feature.id ? 'is-dragging' : ''}`}
                                  onDragStart={(e) => handleDragStart(e, feature.id)}
                                  onDragEnd={handleDragEnd}
                                >
                                  <td className="pf-dnd-col-check">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      aria-label={`Select ${feature.label}`}
                                      onChange={() => toggleCheckSelected(feature.id)}
                                    />
                                  </td>
                                  <td className="pf-dnd-col-grip">
                                    <span
                                      className="pf-dnd-grip"
                                      title="Drag to Available Features"
                                    >
                                      ⋮⋮
                                    </span>
                                  </td>
                                  <td className="pf-dnd-name">{feature.label}</td>
                                  <td className="pf-dnd-col-act">
                                    <button
                                      type="button"
                                      className="pf-dnd-btn pf-dnd-btn-remove"
                                      aria-label={`Remove ${feature.label}`}
                                      onClick={() => removeFeature(feature.id)}
                                    >
                                      × Remove
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : selectedFeatureOptions.length ? (
                        <div className="pf-dnd-empty">
                          <strong>No matching features</strong>
                          <span>
                            No selected features match &ldquo;{selectedQuery.trim()}&rdquo;.
                          </span>
                          <button
                            type="button"
                            className="pf-dnd-empty-reset"
                            onClick={() => setSelectedQuery('')}
                          >
                            Clear search
                          </button>
                        </div>
                      ) : (
                        <div className="pf-dnd-empty is-drop-hint">
                          <strong>Drop features here</strong>
                          <span>
                            Drag items from Available Features or click &ldquo;+ Add&rdquo; to
                            include them.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4: Review & Create */}
            <div hidden={step !== 3} className="pf-step-inner">
              <div className="pf-review-panel">
                <div className="pf-review-cards">
                  <div className="pf-review-box">
                    <div className="pf-review-box-head">
                      <strong>1. Plan Details</strong>
                      <button type="button" className="pf-review-edit" onClick={() => goToStep(0)}>
                        Edit
                      </button>
                    </div>
                    <dl className="pf-review-list">
                      <div>
                        <dt>Plan Name</dt>
                        <dd>{name.trim() || '—'}</dd>
                      </div>
                      <div>
                        <dt>Code / Type</dt>
                        <dd>
                          {code.trim() || '—'} · {type}
                        </dd>
                      </div>
                      <div>
                        <dt>Visibility</dt>
                        <dd>
                          {visibility === 'public'
                            ? 'Publicly Available'
                            : 'Internal / Invite-only'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="pf-review-box">
                    <div className="pf-review-box-head">
                      <strong>2. Pricing &amp; Billing</strong>
                      <button type="button" className="pf-review-edit" onClick={() => goToStep(1)}>
                        Edit
                      </button>
                    </div>
                    <dl className="pf-review-list">
                      <div>
                        <dt>Base Price</dt>
                        <dd>
                          {formatInr(numericBase)} / {cycleSuffix}
                        </dd>
                      </div>
                      <div>
                        <dt>GST &amp; Total</dt>
                        <dd>
                          {gstApplies
                            ? `${gstRate}% (${formatInr(totalAmount, 2)} total)`
                            : 'Not charged'}
                        </dd>
                      </div>
                      <div>
                        <dt>Duration / Trial</dt>
                        <dd>
                          {numericDuration} days ·{' '}
                          {includeTrial ? `${numericTrialDays}d free trial` : 'No trial'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="pf-review-box">
                    <div className="pf-review-box-head">
                      <strong>3. Included Features</strong>
                      <button type="button" className="pf-review-edit" onClick={() => goToStep(2)}>
                        Edit
                      </button>
                    </div>
                    <dl className="pf-review-list pf-review-list-single">
                      <div>
                        <dt>Selected Features</dt>
                        <dd>{selectedFeatureOptions.length} included</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {isCreate ? (
                  <div className="pf-review-note">
                    <Icon name="check" size={15} />
                    <span>
                      This plan will be created as a <strong>Draft</strong>. You can publish it
                      after creation from <strong>Plans &amp; Pricing</strong>.
                    </span>
                  </div>
                ) : (
                  <div className="pf-edit-status">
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
                  </div>
                )}

                <div className="pf-review-actions">
                  <button
                    type="button"
                    className="pf-btn-create"
                    onClick={() => submitPlan(isCreate ? 'Inactive' : status)}
                  >
                    <Icon name="check" size={16} />
                    {isCreate ? 'Create Plan' : 'Save Changes'}
                  </button>
                  <Link className="pf-cancel" to={paths.plans}>
                    Cancel
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Live Stage-Aware Plan Card Preview */}
          <aside className="pf-stage-preview" aria-label="Plan card preview">
            <div className="pf-preview-card" style={{ borderTopColor: activeColorHex }}>
              <div className="pf-preview-head">
                <span className="pf-preview-icon" style={{ background: activeColorHex }}>
                  <Icon name={iconName} size={20} />
                </span>
                <div className="pf-preview-title">
                  <strong>{name.trim() || 'Plan Name'}</strong>
                  <small>
                    {code.trim() || 'Code'} · {type}
                    {step >= 1 ? ` · ${cycle}` : ''}
                  </small>
                </div>
                <span
                  className={`pf-preview-state ${
                    !isCreate && status === 'Active' ? 'is-active' : 'is-draft'
                  }`}
                >
                  {isCreate ? 'Draft' : status === 'Active' ? 'Active' : 'Draft'}
                </span>
              </div>

              {description.trim() && <p className="pf-preview-desc">{description.trim()}</p>}

              {step >= 1 && (
                <div className="pf-preview-price-box">
                  <div className="pf-preview-price">
                    <strong>{basePrice.trim() ? formatInr(numericBase) : '₹—'}</strong>
                    <span>/ {cycleSuffix}</span>
                  </div>
                  <small className="pf-preview-gst">
                    {!basePrice.trim()
                      ? 'Enter a base price to see total'
                      : gstApplies
                        ? `+ ${gstRate}% GST (${formatInr(totalAmount, 2)} total per ${cyclePeriodLabel})`
                        : 'GST not charged'}
                  </small>
                </div>
              )}

              <dl className="pf-preview-meta">
                <div>
                  <dt>Visibility</dt>
                  <dd>
                    {visibility === 'public' ? 'Publicly Available' : 'Internal / Invite-only'}
                  </dd>
                </div>
                {step >= 1 && (
                  <>
                    <div>
                      <dt>Duration</dt>
                      <dd>{durationDays.trim() ? `${numericDuration} days` : '—'}</dd>
                    </div>
                    <div>
                      <dt>GST</dt>
                      <dd>{gstApplies ? `${gstRate}%` : 'Not charged'}</dd>
                    </div>
                    <div>
                      <dt>Free Trial</dt>
                      <dd>{includeTrial ? `${numericTrialDays} days` : 'No trial'}</dd>
                    </div>
                  </>
                )}
              </dl>

              {step >= 2 && (
                <div className="pf-preview-features">
                  <span className="pf-preview-features-title">
                    Included Features ({selectedFeatureLabels.length})
                  </span>
                  {selectedFeatureLabels.length ? (
                    <ul className="pf-preview-chips">
                      {selectedFeatureLabels.map((label) => (
                        <li key={label}>
                          <Icon name="check" size={12} />
                          <span>{label}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <small className="pf-preview-none">No features selected yet</small>
                  )}
                </div>
              )}

              <span className="pf-live-pill">
                {step === 3 ? 'Final Plan Card Preview' : `Stage ${step + 1} Live Preview`}
              </span>
            </div>
          </aside>
        </div>

        {/* Wizard Footer */}
        <div className="pf-wizard-foot">
          <div>
            {step === 0 ? (
              <Link to={paths.plans} className="pf-btn-secondary">
                Cancel
              </Link>
            ) : (
              <button type="button" className="pf-btn-secondary" onClick={goBack}>
                ← Back
              </button>
            )}
          </div>
          <div className="pf-wizard-right">
            <span className="pf-step-indicator">
              Step {step + 1} of {wizardSteps.length}
            </span>
            {step < wizardSteps.length - 1 ? (
              <button type="button" className="pf-btn-nav" onClick={goNext}>
                Continue →
              </button>
            ) : (
              <button
                type="button"
                className="pf-btn-nav"
                onClick={() => submitPlan(isCreate ? 'Inactive' : status)}
              >
                <Icon name="check" size={15} />
                {isCreate ? 'Create Plan' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </section>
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
