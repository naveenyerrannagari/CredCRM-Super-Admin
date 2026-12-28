import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { z } from 'zod';
import { paths } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { offers, owners, regions } from './tenants.mock';
import { useTenantAccounts } from './useTenantAccounts';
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
  status: z.enum(['Active', 'Pending Approval / On Hold']),
  logo: z.instanceof(File).optional(),
});
const contactFields = [
  ['name', 'Business Name', 'e.g. ShivamLoans Financial Services'],
  ['contact', 'Primary Contact Person', 'e.g. Deepak Kumar'],
  ['mobile', 'Mobile Number', '10-digit mobile number'],
  ['email', 'Email Address', 'e.g. contact@shivamloans.com'],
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
export default function AddTenantPage() {
  const navigate = useNavigate();
  const { setSearch } = useOutletContext<{ setSearch: (v: string) => void }>();
  const { create } = useTenantAccounts();
  useEffect(() => {
    document.documentElement.scrollTo?.(0, 0);
  }, []);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useValidatedForm(schema, {
    name: '',
    contact: '',
    mobile: '',
    dialCode: '+91',
    email: '',
    gstin: '',
    city: '',
    region: '',
    address: '',
    plan: String(offers.findIndex((o) => o.plan === 'Free Trial')),
    owner: owners[0],
    wallet: '',
    apiAccess: true,
    status: 'Active',
  });
  const submit = handleSubmit(async ({ name, owner, plan, wallet, status, ...details }) => {
    const offer = offers[Number(plan)]!;
    const createdId = create({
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
    setSearch('');
    document.documentElement.scrollTo?.(0, 0);
    await navigate(paths.tenants, { replace: true, state: { createdId } });
  });
  return (
    <form className="nt" noValidate onSubmit={submit}>
      <PageHeader
        title="Add New Tenant"
        backTo={paths.tenants}
        backLabel="Back to Tenants"
        badge={<span className="nt-badge">New Tenant Onboarding</span>}
        breadcrumbs={[
          { label: 'Dashboard', to: paths.dashboard },
          { label: 'Tenants', to: paths.tenants },
          { label: 'Add New Tenant' },
        ]}
      />
      <p>
        Enter the business details, contact information, subscription plan and onboarding settings
        to create a tenant account.
      </p>
      <section>
        <h2>Business &amp; Contact Details</h2>
        <p>Fields marked with an asterisk (*) are required.</p>
        <LogoUpload onChange={(file) => setValue('logo', file)} />
        <div className="nt-fields">
          {contactFields.map(([key, label, placeholder]) => (
            <div key={key}>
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
              )}
              {errors[key] && (
                <small role="alert" id={'error-' + key}>
                  {errors[key].message}
                </small>
              )}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Subscription &amp; Onboarding Configuration</h2>
        <div className="nt-fields">
          <div>
            <label htmlFor="nt-plan">
              Select Plan <b aria-hidden="true">*</b>
            </label>
            <select id="nt-plan" required {...register('plan')}>
              {offers.map((o, i) => (
                <option value={i} key={i}>
                  {o.plan === 'Free Trial'
                    ? '7-Day Free Trial (₹0)'
                    : o.plan + ' · ' + o.cycle + ' (₹' + o.base.toLocaleString('en-IN') + ' + GST)'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nt-manager">
              Assigned Account Manager <b aria-hidden="true">*</b>
            </label>
            <select id="nt-manager" required {...register('owner')}>
              {owners
                .filter((owner) => owner !== 'Unassigned')
                .map((owner) => (
                  <option key={owner}>{owner}</option>
                ))}
            </select>
          </div>
          <div>
            API Access
            <label className="nt-toggle">
              <input role="switch" type="checkbox" {...register('apiAccess')} />
              Enable live API access
            </label>
          </div>
          <div>
            <label htmlFor="nt-wallet">Initial Wallet Deposit (₹)</label>
            <input
              id="nt-wallet"
              inputMode="decimal"
              placeholder="0.00"
              aria-invalid={!!errors.wallet}
              {...register('wallet')}
            />
            {errors.wallet && <small role="alert">{errors.wallet.message}</small>}
          </div>
          <fieldset>
            <legend>Onboarding Status</legend>
            <label>
              <input type="radio" value="Active" {...register('status')} />
              Active (onboard immediately)
            </label>
            <label>
              <input type="radio" value="Pending Approval / On Hold" {...register('status')} />
              Pending Approval / On Hold
            </label>
          </fieldset>
        </div>
      </section>
      <footer>
        <p>
          <Icon name="info" />
          Mock onboarding only. Welcome emails and live API access are disabled.
        </p>
        <button type="submit" disabled={isSubmitting}>
          <Icon name="plus" />
          Create Tenant Account
        </button>
        <Link to={paths.tenants}>Cancel</Link>
      </footer>
    </form>
  );
}
