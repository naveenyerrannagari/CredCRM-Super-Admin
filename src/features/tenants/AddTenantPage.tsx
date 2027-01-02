import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { z } from 'zod';
import { paths } from '../../app/paths';
import { env } from '../../config/env';
import { RequestError } from '../../shared/api/errors';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { tenantProfiles } from './tenantProfile.mock';
import { saveTenantLogo } from './tenantLogo';
import type { TenantRequest } from './tenants.service';
import { offers, owners, regions, type Account } from './tenants.mock';
import { useCreateTenant, useTenantAccounts } from './useTenantAccounts';
import './add-tenant.css';

const required = z.string().trim().min(1, 'This field is required.');
const schema = z.object({
  name: required,
  contact: required,
  dialCode: required,
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number.'),
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{15}$/, 'Enter a 15-character GSTIN.'),
  city: required,
  region: required,
  address: required,
  plan: required,
  owner: required,
  apiAccess: z.boolean(),
  wallet: z
    .string()
    .regex(/^(?:\d+(?:\.\d{1,2})?)?$/, 'Enter a non-negative amount with up to two decimals.')
    .transform(Number)
    .pipe(z.number().finite()),
  status: z.enum(['Active', 'Inactive', 'Pending Approval / On Hold']),
  logo: z.instanceof(File).optional(),
});
const stepMeta = [
  {
    id: 0,
    label: 'Organization',
    title: 'Organization details',
    subtitle: 'Basic tenant logo and primary contact information.',
  },
  {
    id: 1,
    label: 'Business & Address',
    title: 'Business & address details',
    subtitle: 'GST registration and registered office address.',
  },
  {
    id: 2,
    label: 'Choose plan',
    title: 'Subscription & payment',
    subtitle: 'Select a subscription plan, account manager and wallet amount.',
  },
  {
    id: 3,
    label: 'Provisioning',
    title: 'Review & provisioning',
    subtitle: 'Configure API access, status and review details before saving.',
  },
] as const;

const stepFields = [
  ['name', 'contact', 'dialCode', 'mobile', 'email'],
  ['gstin', 'city', 'region', 'address'],
  ['plan', 'owner', 'wallet'],
  ['apiAccess', 'status'],
] as const;

const orgFields = [
  ['name', 'Business Name', 'e.g. ShivamLoans Financial Services'],
  ['contact', 'Primary Contact Person', 'e.g. Deepak Kumar'],
  ['mobile', 'Mobile Number', '10-digit mobile number'],
  ['email', 'Email Address', 'e.g. contact@shivamloans.com'],
] as const;

const addressFields = [
  ['gstin', 'GSTIN', 'Enter the 15-character GSTIN'],
  ['city', 'City', 'e.g. Gaya'],
  ['region', 'State', 'Select a state'],
  ['address', 'Registered Address', 'Registered office address'],
] as const;

function LogoUpload({ onChange }: { onChange: (file?: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function choose(file?: File) {
    if (
      file &&
      (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type) ||
        file.size > 2 * 1024 * 1024)
    ) {
      setError('Choose a PNG, JPG or SVG file up to 2 MB.');
      return;
    }
    setError('');
    setPreview(file ? URL.createObjectURL(file) : '');
    onChange(file);
  }
  return (
    <div className="nt-logo">
      <div>
        Business Logo{' '}
        {preview && (
          <button type="button" onClick={() => choose()}>
            Remove logo
          </button>
        )}
      </div>
      <input
        ref={input}
        aria-label="Business logo"
        hidden
        type="file"
        accept="image/png,image/jpeg,image/svg+xml"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) choose(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        className="nt-drop"
        data-dragging={dragging}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files[0]);
        }}
      >
        <span className="nt-avatar">
          {preview ? (
            <img
              alt="Business logo preview"
              src={preview}
              onError={() => {
                choose();
                setError('This image could not be opened.');
              }}
            />
          ) : (
            <Icon name="building" size={32} />
          )}
          <Icon name="camera" />
        </span>
        <span className="nt-upload">
          <Icon name="upload" size={28} />
        </span>
        <span className="nt-guide">
          <strong>Upload Business Logo</strong>Drag and drop or click to upload
          <small>PNG, JPG or SVG up to 2 MB. A square image works best.</small>
        </span>
        <span className="nt-browse">Browse file</span>
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
export default function AddTenantPage({ mode = 'create' }: { mode?: 'create' | 'edit' }) {
  const isEdit = mode === 'edit';
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { setSearch } = useOutletContext<{ setSearch: (v: string) => void }>();
  const { data, create, update } = useTenantAccounts();
  const existing = isEdit ? data.find((row) => row.id === tenantId) : undefined;
  const seedProfile = existing ? tenantProfiles[existing.id] : undefined;

  useEffect(() => {
    document.documentElement.scrollTo?.(0, 0);
  }, []);

  if (isEdit && !existing) {
    return (
      <div className="nt">
        <PageHeader
          title="Tenant not found"
          backTo={paths.tenants}
          backLabel="Back to Tenants"
          breadcrumbs={[
            { label: 'Dashboard', to: paths.dashboard },
            { label: 'Tenants', to: paths.tenants },
            { label: 'Edit Tenant' },
          ]}
        />
        <section>
          <p>We could not find a tenant account with ID {tenantId}.</p>
          <Link to={paths.tenants}>Back to Tenants</Link>
        </section>
      </div>
    );
  }

  return (
    <TenantForm
      key={isEdit ? existing!.id : 'create'}
      mode={mode}
      existing={existing}
      seedProfile={seedProfile}
      onCreate={create}
      onUpdate={update}
      setSearch={setSearch}
      navigate={navigate}
    />
  );
}

function TenantForm({
  mode,
  existing,
  seedProfile,
  onCreate,
  onUpdate,
  setSearch,
  navigate,
}: {
  mode: 'create' | 'edit';
  existing?: Account;
  seedProfile?: (typeof tenantProfiles)[string];
  onCreate: (values: Omit<Account, 'id'>) => string;
  onUpdate: (id: string, values: Omit<Account, 'id'>) => void;
  setSearch: (v: string) => void;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const isEdit = mode === 'edit';
  const rawMobile = existing?.details?.mobile ?? seedProfile?.mobile ?? '';
  const initialMobile = /^\d{10}$/.test(rawMobile) ? rawMobile : '';
  const initialOfferIdx = existing
    ? Math.max(0, offers.indexOf(existing.offer))
    : offers.findIndex((o) => o.plan === 'Free Trial');

  const { register, handleSubmit, setValue, trigger, watch, reset, formState } = useValidatedForm(
    schema,
    {
      name: existing?.name ?? '',
      contact: existing?.details?.contact ?? seedProfile?.contactName ?? '',
      mobile: initialMobile,
      dialCode: existing?.details?.dialCode ?? '+91',
      email: existing?.details?.email ?? seedProfile?.email ?? '',
      gstin: existing?.details?.gstin ?? seedProfile?.gstin ?? '',
      city: existing?.details?.city ?? seedProfile?.city ?? '',
      region: existing?.details?.region ?? seedProfile?.region ?? '',
      address: existing?.details?.address ?? '',
      plan: String(initialOfferIdx),
      owner: existing?.owner ?? owners[0],
      wallet: existing ? String(existing.wallet) : '',
      apiAccess: existing?.details?.apiAccess ?? seedProfile?.apiAccess ?? true,
      status: existing?.status ?? 'Active',
    },
  );
  const { errors, isSubmitting } = formState;
  const createMutation = useCreateTenant();
  const busy = isSubmitting || createMutation.isPending;

  const [step, setStep] = useState(0);
  const [apiNotice, setApiNotice] = useState('');
  const watched = watch();
  const selectedOffer = offers[Number(watched.plan)] ?? offers[0];
  const currentMeta = stepMeta[step]!;

  async function goNext() {
    const valid = await trigger([...stepFields[step]!]);
    if (!valid) return;
    setStep((prev) => Math.min(prev + 1, stepMeta.length - 1));
    document.documentElement.scrollTo?.(0, 0);
  }

  function goBack() {
    setStep((prev) => Math.max(prev - 1, 0));
    document.documentElement.scrollTo?.(0, 0);
  }
  const submit = handleSubmit(async ({ name, owner, plan, wallet, status, ...details }) => {
    if (busy) return;
    if (isEdit && existing) {
      if (env.VITE_DATA_SOURCE === 'api') {
        setApiNotice(
          'Updating tenant accounts is not available yet (PUT/PATCH /tenants/{id} API is missing).',
        );
        return;
      }
      setApiNotice('');
      const offer = offers[Number(plan)]!;
      onUpdate(existing.id, {
        name,
        owner,
        wallet,
        status,
        offer,
        details: { ...details, logo: details.logo ?? existing.details?.logo },
        digits: details.mobile.slice(-4),
        used: existing.used,
        seats: existing.seats,
        remark: existing.remark,
        days: offer.plan === 'Free Trial' ? existing.days || 7 : 0,
      });
      setSearch('');
      document.documentElement.scrollTo?.(0, 0);
      await navigate(paths.tenants, { replace: true, state: { updatedId: existing.id } });
      return;
    }
    setApiNotice('');
    const offer = offers[Number(plan)]!;
    if (offer.base < 0 || offer.tax < 0) {
      setApiNotice('Plan base price and tax must be non-negative.');
      return;
    }
    if (env.VITE_DATA_SOURCE === 'api') {
      const payload: TenantRequest = {
        name,
        owner,
        wallet,
        status,
        offer: {
          plan: offer.plan,
          cycle: offer.cycle,
          base: offer.base,
          tax: offer.tax,
        },
        details: {
          contact: details.contact,
          mobile: details.mobile,
          dialCode: details.dialCode,
          email: details.email,
          gstin: details.gstin.toUpperCase(),
          city: details.city,
          region: details.region,
          address: details.address,
          apiAccess: Boolean(details.apiAccess),
        },
      };
      try {
        const created = await createMutation.mutateAsync(payload);
        if (details.logo) {
          await saveTenantLogo(created.id, details.logo);
        }
        reset();
        setSearch('');
        document.documentElement.scrollTo?.(0, 0);
        await navigate(paths.tenants, {
          replace: true,
          state: {
            createdTenant: {
              id: created.id,
              name: created.name,
              status: created.status,
            },
          },
        });
      } catch (err) {
        setApiNotice(
          err instanceof RequestError ? err.message : 'Unable to create tenant. Please try again.',
        );
      }
      return;
    }
    const createdId = onCreate({
      name,
      owner,
      wallet,
      status,
      offer,
      details,
      digits: details.mobile.slice(-4),
      used: 0,
      seats: 1,
      remark: 'New tenant',
      days: offer.plan === 'Free Trial' ? 7 : 0,
    });
    if (details.logo) {
      await saveTenantLogo(createdId, details.logo);
    }
    setSearch('');
    document.documentElement.scrollTo?.(0, 0);
    await navigate(paths.tenants, { replace: true, state: { createdId } });
  });

  const managerOptions =
    isEdit && existing?.owner === 'Unassigned'
      ? owners
      : owners.filter((owner) => owner !== 'Unassigned');

  return (
    <form className="nt" noValidate onSubmit={submit}>
      <PageHeader
        title={isEdit ? 'Edit Tenant' : 'Tenant Onboarding'}
        backTo={paths.tenants}
        backLabel="Back to Tenants"
        badge={<span className="nt-badge">{isEdit ? existing!.id : 'New Tenant Onboarding'}</span>}
        breadcrumbs={[
          { label: 'Dashboard', to: paths.dashboard },
          { label: 'Tenants', to: paths.tenants },
          { label: isEdit ? 'Edit Tenant' : 'Add New Tenant' },
        ]}
      />
      <p>
        {isEdit
          ? 'Update the business details, contact information, subscription plan and account settings.'
          : 'Create an organization and initiate its subscription in 4 quick steps.'}
      </p>
      {apiNotice && (
        <p role="alert" style={{ color: '#b42318', margin: '0 0 12px', fontWeight: 500 }}>
          {apiNotice}
        </p>
      )}
      <section className="nt-wizard-card">
        <nav className="nt-stepper" aria-label="Onboarding steps">
          {stepMeta.map((item, idx) => {
            const state = idx < step ? 'done' : idx === step ? 'active' : 'upcoming';
            return (
              <button
                key={item.id}
                type="button"
                className={`nt-step ${state}`}
                aria-current={idx === step ? 'step' : undefined}
                disabled={idx > step}
                onClick={() => {
                  if (idx <= step) setStep(idx);
                }}
              >
                <span className="nt-step-num">
                  {idx < step ? <Icon name="check" size={14} /> : idx + 1}
                </span>
                <span className="nt-step-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="nt-step-head">
          <h2>{currentMeta.title}</h2>
          <p>{currentMeta.subtitle}</p>
        </div>

        <div hidden={step !== 0}>
          <LogoUpload onChange={(file) => setValue('logo', file)} />
          <div className="nt-fields nt-fields-2col">
            {orgFields.map(([key, label, placeholder]) => (
              <div key={key}>
                <label htmlFor={'nt-' + key}>
                  {label} <b aria-hidden="true">*</b>
                </label>
                <div className={key === 'mobile' ? 'nt-mobile' : undefined}>
                  {key === 'mobile' && (
                    <select aria-label="Country code" {...register('dialCode')}>
                      {['+91', '+1', '+44', '+61', '+971'].map((code) => (
                        <option key={code}>{code}</option>
                      ))}
                    </select>
                  )}
                  <input
                    id={'nt-' + key}
                    required
                    type={key === 'email' ? 'email' : key === 'mobile' ? 'tel' : 'text'}
                    placeholder={placeholder}
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? 'error-' + key : undefined}
                    {...register(key)}
                  />
                </div>
                {errors[key] && (
                  <small role="alert" id={'error-' + key}>
                    {errors[key].message}
                  </small>
                )}
              </div>
            ))}
          </div>
        </div>

        <div hidden={step !== 1}>
          <div className="nt-fields nt-fields-2col">
            {addressFields.map(([key, label, placeholder]) => (
              <div key={key} className={key === 'address' ? 'nt-span-2' : undefined}>
                <label htmlFor={'nt-' + key}>
                  {label} <b aria-hidden="true">*</b>
                </label>
                {key === 'region' ? (
                  <select
                    id="nt-region"
                    required
                    aria-invalid={!!errors.region}
                    aria-describedby={errors.region ? 'error-region' : undefined}
                    {...register('region')}
                  >
                    <option value="">{placeholder}</option>
                    {regions.map((region) => (
                      <option key={region}>{region}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={'nt-' + key}
                    required
                    type="text"
                    placeholder={placeholder}
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? 'error-' + key : undefined}
                    {...register(key)}
                  />
                )}
                {errors[key] && (
                  <small role="alert" id={'error-' + key}>
                    {errors[key].message}
                  </small>
                )}
              </div>
            ))}
          </div>
        </div>

        <div hidden={step !== 2}>
          <div className="nt-plan-cards" role="radiogroup" aria-label="Choose a subscription plan">
            {offers.map((o, i) => {
              const selected = String(i) === String(watched.plan);
              const total = o.base + o.tax;
              return (
                <button
                  key={`${o.plan}-${o.cycle}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={selected ? 'nt-plan-card is-selected' : 'nt-plan-card'}
                  onClick={() => setValue('plan', String(i))}
                >
                  <div className="nt-plan-card-top">
                    <strong>{o.plan}</strong>
                    <span className="nt-plan-cycle">{o.cycle}</span>
                  </div>
                  <div className="nt-plan-price">
                    <b>₹{total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b>
                    <small>
                      {o.base === 0
                        ? 'No charge during trial'
                        : `₹${o.base.toLocaleString('en-IN')} + ₹${o.tax.toFixed(2)} GST`}
                    </small>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="nt-fields nt-fields-2col" style={{ marginTop: 16 }}>
            <div>
              <label htmlFor="nt-plan">
                Selected Plan <b aria-hidden="true">*</b>
              </label>
              <select id="nt-plan" required {...register('plan')}>
                {offers.map((o, i) => (
                  <option value={i} key={i}>
                    {o.plan === 'Free Trial'
                      ? '7-Day Free Trial (₹0)'
                      : o.plan +
                        ' · ' +
                        o.cycle +
                        ' (₹' +
                        o.base.toLocaleString('en-IN') +
                        ' + GST)'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nt-manager">
                Assigned Account Manager <b aria-hidden="true">*</b>
              </label>
              <select id="nt-manager" required {...register('owner')}>
                {managerOptions.map((owner) => (
                  <option key={owner}>{owner}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nt-wallet">
                {isEdit ? 'Wallet Balance (₹)' : 'Initial Wallet Deposit (₹)'}
              </label>
              <input
                id="nt-wallet"
                inputMode="decimal"
                placeholder="0.00"
                aria-invalid={!!errors.wallet}
                {...register('wallet')}
              />
              {errors.wallet && <small role="alert">{errors.wallet.message}</small>}
            </div>
          </div>
        </div>

        <div hidden={step !== 3}>
          <div className="nt-fields nt-fields-2col">
            <div>
              API Access
              <label className="nt-toggle">
                <input role="switch" type="checkbox" {...register('apiAccess')} />
                Enable live API access
              </label>
            </div>
            <fieldset>
              <legend>{isEdit ? 'Account Status' : 'Onboarding Status'}</legend>
              <label>
                <input type="radio" value="Active" {...register('status')} />
                {isEdit ? 'Active' : 'Active (onboard immediately)'}
              </label>
              <label>
                <input type="radio" value="Inactive" {...register('status')} />
                Inactive
              </label>
              <label>
                <input type="radio" value="Pending Approval / On Hold" {...register('status')} />
                Pending Approval / On Hold
              </label>
            </fieldset>
          </div>

          <div className="nt-review">
            <h3>Summary Review</h3>
            <dl>
              <div>
                <dt>Business Name</dt>
                <dd>{watched.name || '—'}</dd>
              </div>
              <div>
                <dt>Primary Contact</dt>
                <dd>{watched.contact || '—'}</dd>
              </div>
              <div>
                <dt>Mobile</dt>
                <dd>
                  {watched.dialCode} {watched.mobile || '—'}
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{watched.email || '—'}</dd>
              </div>
              <div>
                <dt>GSTIN</dt>
                <dd>{(watched.gstin || '').toUpperCase() || '—'}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{[watched.city, watched.region].filter(Boolean).join(', ') || '—'}</dd>
              </div>
              <div>
                <dt>Plan &amp; Cycle</dt>
                <dd>
                  {selectedOffer.plan} · {selectedOffer.cycle} (₹
                  {(selectedOffer.base + selectedOffer.tax).toLocaleString('en-IN', {
                    maximumFractionDigits: 2,
                  })}
                  )
                </dd>
              </div>
              <div>
                <dt>Account Manager</dt>
                <dd>{watched.owner || '—'}</dd>
              </div>
              <div>
                <dt>Wallet</dt>
                <dd>₹{watched.wallet ? Number(watched.wallet).toFixed(2) : '0.00'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{watched.status}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="nt-wizard-foot">
          <div className="nt-wizard-left">
            {step === 0 ? (
              <Link to={paths.tenants} className="nt-btn-secondary">
                Cancel
              </Link>
            ) : (
              <button type="button" className="nt-btn-secondary" onClick={goBack}>
                ← Back
              </button>
            )}
          </div>
          <div className="nt-wizard-right">
            <span className="nt-step-indicator">
              Step {step + 1} of {stepMeta.length}
            </span>
            {step < stepMeta.length - 1 ? (
              <button
                key="next-btn"
                type="button"
                className="nt-btn-primary"
                onClick={() => void goNext()}
              >
                Continue →
              </button>
            ) : (
              <button key="submit-btn" type="submit" className="nt-btn-primary" disabled={busy}>
                <Icon name={isEdit ? 'check' : 'plus'} />
                {busy
                  ? isEdit
                    ? 'Saving…'
                    : 'Creating…'
                  : isEdit
                    ? 'Save Changes'
                    : 'Create Tenant Account'}
              </button>
            )}
          </div>
        </div>
      </section>
      <p className="nt-foot-note">
        <Icon name="info" />
        {env.VITE_DATA_SOURCE === 'api' && !isEdit
          ? 'New tenant details will be saved directly to the backend.'
          : isEdit
            ? 'Mock updates only. Changes are saved in the current session.'
            : 'Mock onboarding only. Welcome emails and live API access are disabled.'}
      </p>
    </form>
  );
}
