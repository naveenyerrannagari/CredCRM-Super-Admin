import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { addOnCatalog } from './tenantProfile.mock';
import type { AddOnKey } from './tenantProfile.types';
import { TenantProfileTabs } from './TenantProfileTabs';
import { offers, owners, remarks, type Account } from './tenants.mock';
import { useTenantProfile } from './useTenantProfile';
import './tenant-profile.css';

const formatInr = (value: number, decimals = 2) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const planNames = [...new Set(offers.map((o) => o.plan))];

function ProfileContent({
  account,
  profile,
  origin,
  onFollowUp,
  onApiToggle,
  onUpgrade,
  onWalletAdjust,
  onSaveAddOns,
}: {
  account: Account;
  profile: NonNullable<ReturnType<typeof useTenantProfile>['profile']>;
  origin: { to: string; label: string };
  onFollowUp: (input: { followUpAt: string; remark: string; owner: string }) => void;
  onApiToggle: (enabled: boolean) => void;
  onUpgrade: (input: {
    offerIndex: number;
    effective: 'Immediately' | 'Next billing cycle';
  }) => void;
  onWalletAdjust: (input: {
    type: 'Recharge' | 'Debit';
    amount: number;
    reason: string;
  }) => { ok: true } | { ok: false; error: string };
  onSaveAddOns: (addOns: Record<AddOnKey, boolean>) => void;
}) {
  const upgradeRef = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState('');
  const [revealed, setRevealed] = useState({ mobile: false, email: false, gstin: false });

  // Follow-up toolbar state
  const [followUpAt, setFollowUpAt] = useState(profile.followUpAt);
  const [remark, setRemark] = useState(account.remark);
  const [owner, setOwner] = useState(account.owner);

  // Upgrade plan state
  const [selectedPlan, setSelectedPlan] = useState<string>(() =>
    account.offer.plan === 'Free Trial' ? 'Premium' : account.offer.plan,
  );
  const availableCycles = offers.filter((o) => o.plan === selectedPlan);
  const [selectedCycle, setSelectedCycle] = useState<string>(
    () => availableCycles[0]?.cycle ?? 'Monthly',
  );
  const [effectiveDate, setEffectiveDate] = useState<'Immediately' | 'Next billing cycle'>(
    'Immediately',
  );
  const resolvedOfferIndex = (() => {
    const exact = offers.findIndex((o) => o.plan === selectedPlan && o.cycle === selectedCycle);
    if (exact >= 0) return exact;
    const byPlan = offers.findIndex((o) => o.plan === selectedPlan);
    return byPlan >= 0 ? byPlan : 0;
  })();
  const selectedOffer = offers[resolvedOfferIndex]!;

  // Wallet adjustment state
  const [walletType, setWalletType] = useState<'Recharge' | 'Debit'>('Recharge');
  const [walletAmount, setWalletAmount] = useState('');
  const [walletReason, setWalletReason] = useState('');
  const [walletError, setWalletError] = useState('');

  // Add-on draft state
  const [addOnDraft, setAddOnDraft] = useState<Record<AddOnKey, boolean>>(profile.addOns);
  const enabledCount = Object.values(addOnDraft).filter(Boolean).length;
  const totalAddOns = addOnCatalog.length;

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function flash(message: string) {
    setNotice(message);
  }

  function handlePlanChange(plan: string) {
    setSelectedPlan(plan);
    const firstCycle = offers.find((o) => o.plan === plan)?.cycle ?? 'Monthly';
    setSelectedCycle(firstCycle);
  }

  function handleWalletSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(walletAmount);
    if (!walletAmount.trim() || Number.isNaN(numeric) || numeric <= 0) {
      setWalletError('Enter a valid amount greater than 0.');
      return;
    }
    const result = onWalletAdjust({ type: walletType, amount: numeric, reason: walletReason });
    if (!result.ok) {
      setWalletError(result.error);
      return;
    }
    setWalletError('');
    setWalletAmount('');
    setWalletReason('');
    flash(
      `Wallet ${walletType === 'Recharge' ? 'recharged' : 'debited'} by ${formatInr(numeric)}.`,
    );
  }

  const bureauTotal = Number(
    (profile.bureau.baseFee * (1 + profile.bureau.gstRate / 100)).toFixed(2),
  );
  const currentTotal = Number((account.offer.base + account.offer.tax).toFixed(2));

  return (
    <div className="tp">
      {notice && (
        <div className="tp-notice" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <PageHeader
        title={profile.businessName}
        backTo={origin.to}
        backLabel={`Back to ${origin.label}`}
        subtitle={`${account.id} · ${profile.city}, ${profile.region}`}
        breadcrumbs={
          origin.to === paths.dashboard
            ? [{ label: 'Dashboard', to: paths.dashboard }, { label: 'Tenant Profile' }]
            : [
                { label: 'Dashboard', to: paths.dashboard },
                { label: origin.label, to: origin.to },
                { label: 'Tenant Profile' },
              ]
        }
        actions={
          <form
            className="tp-followup"
            onSubmit={(e) => {
              e.preventDefault();
              onFollowUp({ followUpAt, remark, owner });
              flash('Follow-up details updated.');
            }}
          >
            <label>
              <span>Follow-up date &amp; time</span>
              <input
                type="datetime-local"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
              />
            </label>
            <label>
              <span>Remark</span>
              <select value={remark} onChange={(e) => setRemark(e.target.value)}>
                {remarks.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Assigned to</span>
              <select value={owner} onChange={(e) => setOwner(e.target.value)}>
                {owners.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="tp-btn-primary">
              Update Follow-up
            </button>
          </form>
        }
      />

      <div className="tp-layout">
        <div className="tp-col-left">
          {/* Basic information */}
          <section className="tp-card" aria-labelledby="tp-basic-title">
            <div className="tp-card-head">
              <h2 id="tp-basic-title">
                <Icon name="person" size={17} />
                Basic information
              </h2>
              <div className="tp-head-actions">
                <span className="tp-status-pill" data-active={account.status === 'Active'}>
                  {account.status} · {account.offer.plan}
                </span>
                <button
                  type="button"
                  className="tp-btn-primary"
                  onClick={() => upgradeRef.current?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Upgrade plan
                </button>
              </div>
            </div>

            <dl className="tp-info-grid">
              <div>
                <dt>Account ID</dt>
                <dd>{profile.accountId}</dd>
              </div>
              <div>
                <dt>Contact</dt>
                <dd>{profile.contactName}</dd>
              </div>
              <div>
                <dt>Mobile</dt>
                <dd className="tp-secret-cell">
                  <span>
                    {revealed.mobile
                      ? (profile.mobileFull ??
                        (account.details?.mobile
                          ? `${account.details.dialCode} ${account.details.mobile}`
                          : profile.mobile))
                      : profile.mobile}
                  </span>
                  <button
                    type="button"
                    className="tp-eye-btn"
                    aria-label={revealed.mobile ? 'Hide mobile number' : 'Show mobile number'}
                    aria-pressed={revealed.mobile}
                    title={revealed.mobile ? 'Hide mobile number' : 'Show mobile number'}
                    onClick={() => setRevealed((prev) => ({ ...prev, mobile: !prev.mobile }))}
                  >
                    <Icon name={revealed.mobile ? 'eyeOff' : 'eye'} size={14} />
                  </button>
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd className="tp-secret-cell">
                  <span>
                    {revealed.email
                      ? (profile.emailFull ?? account.details?.email ?? profile.email)
                      : profile.email}
                  </span>
                  <button
                    type="button"
                    className="tp-eye-btn"
                    aria-label={revealed.email ? 'Hide email address' : 'Show email address'}
                    aria-pressed={revealed.email}
                    title={revealed.email ? 'Hide email address' : 'Show email address'}
                    onClick={() => setRevealed((prev) => ({ ...prev, email: !prev.email }))}
                  >
                    <Icon name={revealed.email ? 'eyeOff' : 'eye'} size={14} />
                  </button>
                </dd>
              </div>
              <div>
                <dt>GSTIN</dt>
                <dd className="tp-secret-cell">
                  <span>
                    {revealed.gstin
                      ? (profile.gstinFull ?? account.details?.gstin ?? profile.gstin)
                      : profile.gstin}
                  </span>
                  <button
                    type="button"
                    className="tp-eye-btn"
                    aria-label={revealed.gstin ? 'Hide GSTIN' : 'Show GSTIN'}
                    aria-pressed={revealed.gstin}
                    title={revealed.gstin ? 'Hide GSTIN' : 'Show GSTIN'}
                    onClick={() => setRevealed((prev) => ({ ...prev, gstin: !prev.gstin }))}
                  >
                    <Icon name={revealed.gstin ? 'eyeOff' : 'eye'} size={14} />
                  </button>
                </dd>
              </div>
              <div>
                <dt>City</dt>
                <dd>{profile.city}</dd>
              </div>
              <div>
                <dt>Wallet balance</dt>
                <dd>{formatInr(account.wallet)}</dd>
              </div>
              <div>
                <dt>API access</dt>
                <dd>
                  <label className="tp-switch">
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label="API access"
                      checked={profile.apiAccess}
                      onChange={(e) => {
                        onApiToggle(e.target.checked);
                        flash(`API access ${e.target.checked ? 'enabled' : 'disabled'}.`);
                      }}
                    />
                  </label>
                </dd>
              </div>
            </dl>

            <div className="tp-plan-strip">
              <Icon name="calendar" size={16} />
              <strong>{account.offer.plan} Plan</strong>
              <span>{profile.currentPeriod}</span>
              <b>{formatInr(currentTotal)}</b>
            </div>
          </section>

          {/* Upgrade plan */}
          <section
            className="tp-card tp-upgrade-card"
            ref={upgradeRef}
            aria-labelledby="tp-up-title"
          >
            <h2 id="tp-up-title">
              <Icon name="trend" size={17} />
              Upgrade plan
            </h2>
            <div className="tp-upgrade-grid">
              <label>
                <span>Select plan</span>
                <select value={selectedPlan} onChange={(e) => handlePlanChange(e.target.value)}>
                  {planNames.map((plan) => {
                    const first = offers.find((o) => o.plan === plan)!;
                    return (
                      <option key={plan} value={plan}>
                        {plan} · ₹{first.base.toLocaleString('en-IN')}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label>
                <span>Billing cycle</span>
                <select value={selectedCycle} onChange={(e) => setSelectedCycle(e.target.value)}>
                  {availableCycles.map((o) => (
                    <option key={o.cycle} value={o.cycle}>
                      {o.cycle === 'Monthly'
                        ? 'Monthly (30 days)'
                        : o.cycle === 'Yearly'
                          ? 'Yearly (365 days)'
                          : '7 days trial'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Effective date</span>
                <select
                  value={effectiveDate}
                  onChange={(e) =>
                    setEffectiveDate(e.target.value as 'Immediately' | 'Next billing cycle')
                  }
                >
                  <option value="Immediately">Immediately</option>
                  <option value="Next billing cycle">Next billing cycle</option>
                </select>
              </label>
            </div>
            <div className="tp-upgrade-foot">
              <small>
                {formatInr(selectedOffer.base)} base + {formatInr(selectedOffer.tax)} GST (18%)
              </small>
              <button
                type="button"
                className="tp-btn-primary"
                onClick={() => {
                  onUpgrade({ offerIndex: resolvedOfferIndex, effective: effectiveDate });
                  flash(`Plan updated to ${selectedOffer.plan} (${selectedOffer.cycle}).`);
                }}
              >
                Upgrade plan
              </button>
            </div>
          </section>

          {/* Bureau verification pricing */}
          <section className="tp-card tp-bureau-card" aria-label="Credit bureau configuration">
            <div className="tp-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bureau</th>
                    <th>Provider</th>
                    <th>Base fee</th>
                    <th>Mobile report</th>
                    <th>Incl. {profile.bureau.gstRate}% GST</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>{profile.bureau.bureau}</strong>
                    </td>
                    <td>{profile.bureau.provider}</td>
                    <td>{formatInr(profile.bureau.baseFee, 0)}</td>
                    <td>{profile.bureau.mobileReport ? 'Yes' : 'No'}</td>
                    <td>{formatInr(bureauTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="tp-bureau-foot">
              <div>
                <span>PAN verification</span>
                <span className={`tp-pill ${profile.bureau.panVerification ? 'active' : 'muted'}`}>
                  {profile.bureau.panVerification ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <div>
                <span>Mobile-to-PAN prefill</span>
                <strong>{profile.bureau.mobileToPanPrefill}</strong>
              </div>
            </div>
          </section>

          {/* Wallet adjustment */}
          <section className="tp-card" aria-labelledby="tp-wallet-title">
            <div className="tp-card-head">
              <h2 id="tp-wallet-title">
                <Icon name="card" size={17} />
                Wallet adjustment
              </h2>
              <span className="tp-balance">Balance {formatInr(account.wallet)}</span>
            </div>
            <form className="tp-wallet-form" onSubmit={handleWalletSubmit} noValidate>
              <div className="tp-wallet-row">
                <label>
                  <span>Adjustment type</span>
                  <select
                    value={walletType}
                    onChange={(e) => setWalletType(e.target.value as 'Recharge' | 'Debit')}
                  >
                    <option value="Recharge">Recharge</option>
                    <option value="Debit">Debit</option>
                  </select>
                </label>
                <label>
                  <span>Amount (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={walletAmount}
                    onChange={(e) => {
                      setWalletAmount(e.target.value);
                      setWalletError('');
                    }}
                  />
                </label>
                <button type="submit" className="tp-btn-primary">
                  <Icon name="plus" size={15} />
                  {walletType === 'Recharge' ? 'Recharge wallet' : 'Deduct wallet'}
                </button>
              </div>
              <input
                type="text"
                aria-label="Reason for wallet adjustment"
                placeholder="Enter a reason for the adjustment"
                value={walletReason}
                onChange={(e) => setWalletReason(e.target.value)}
              />
              {walletError && (
                <p role="alert" className="tp-error">
                  {walletError}
                </p>
              )}
              <small className="tp-helper">
                Each adjustment appears in Wallet Transactions with its description.
              </small>
            </form>
          </section>
        </div>

        {/* Right column: Add-ons */}
        <section className="tp-card tp-addons-card" aria-labelledby="tp-addons-title">
          <div className="tp-card-head">
            <div>
              <h2 id="tp-addons-title">
                <Icon name="layers" size={17} />
                Add-on features &amp; integrations
              </h2>
              <p>Choose which services this tenant can use.</p>
            </div>
            <span className="tp-count-pill">
              {enabledCount} of {totalAddOns} enabled
            </span>
          </div>

          <ul className="tp-addon-list">
            {addOnCatalog.map((item) => {
              const checked = addOnDraft[item.key];
              return (
                <li key={item.key}>
                  <span className="tp-addon-icon">
                    <Icon name={item.icon} size={18} />
                  </span>
                  <div className="tp-addon-copy">
                    <div className="tp-addon-title">
                      <strong>{item.title}</strong>
                      <span>{item.category}</span>
                    </div>
                    <small>{item.description}</small>
                  </div>
                  <label className="tp-switch">
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label={item.title}
                      checked={checked}
                      onChange={(e) =>
                        setAddOnDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                    />
                  </label>
                </li>
              );
            })}
          </ul>

          <div className="tp-addon-foot">
            <button
              type="button"
              onClick={() => {
                setAddOnDraft(profile.addOns);
                flash('Add-on changes reset.');
              }}
            >
              Reset changes
            </button>
            <button
              type="button"
              className="tp-btn-primary"
              onClick={() => {
                onSaveAddOns(addOnDraft);
                flash('Add-on settings saved.');
              }}
            >
              Save add-on settings
            </button>
          </div>
        </section>
      </div>

      <TenantProfileTabs profile={profile} />
    </div>
  );
}

export default function TenantProfilePage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const {
    account,
    profile,
    isLoading,
    error,
    refetch,
    updateFollowUp,
    toggleApiAccess,
    upgradePlan,
    adjustWallet,
    saveAddOns,
  } = useTenantProfile(tenantId);

  const location = useLocation();
  const origin = (location.state as { from?: { to: string; label: string } } | null)?.from ?? {
    to: paths.tenants,
    label: 'Tenants',
  };

  if (!account) {
    return (
      <section className="tp-card tp-not-found">
        <h1>Tenant not found</h1>
        <p>We could not find a tenant account for ID "{tenantId}".</p>
        <Link className="tp-btn-primary tp-link-btn" to={origin.to}>
          <Icon name="back" size={15} />
          Back to {origin.label}
        </Link>
      </section>
    );
  }

  if (isLoading) return <Loading />;
  if (error || !profile) return <Failure error={error} retry={() => void refetch()} />;

  return (
    <ProfileContent
      key={account.id}
      account={account}
      profile={profile}
      origin={origin}
      onFollowUp={updateFollowUp}
      onApiToggle={toggleApiAccess}
      onUpgrade={upgradePlan}
      onWalletAdjust={adjustWallet}
      onSaveAddOns={saveAddOns}
    />
  );
}
