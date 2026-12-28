import { useEffect, useRef } from 'react';
import { z } from 'zod';
import { useValidatedForm } from '../../shared/forms/useValidatedForm';
import { type Account, accountStatuses, offers, owners, remarks } from './tenants.mock';

export type DialogState = { mode: 'manage' | 'view' | 'more'; account: Account };
const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a tenant name.'),
    digits: z
      .string()
      .trim()
      .regex(/^\d{4}$/, 'Enter the last four digits.'),
    offer: z.string(),
    owner: z.string(),
    remark: z.string(),
    status: z.enum(accountStatuses),
    used: z.number().int().min(0),
    seats: z.number().int().positive(),
  })
  .refine((data) => data.used <= data.seats, {
    path: ['used'],
    message: 'Used seats exceed total seats.',
  });
function Editor({
  account,
  save,
}: {
  account: Account;
  save: (data: Omit<Account, 'id'>) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useValidatedForm(schema, {
    name: account.name,
    digits: account.digits,
    offer: String(offers.indexOf(account.offer)),
    status: account.status,
    owner: account.owner,
    remark: account.remark,
    used: account.used,
    seats: account.seats,
  });
  return (
    <form
      onSubmit={handleSubmit((values) => {
        const offer = offers[Number(values.offer)]!;
        save({
          ...values,
          offer,
          wallet: account.wallet,
          details: account.details && {
            ...account.details,
            mobile: account.details.mobile.slice(0, -4) + values.digits,
          },
          days: offer.plan === 'Free Trial' ? account.days || 7 : 0,
        });
      })}
    >
      <label>
        Tenant name
        <input {...register('name')} autoFocus />
      </label>
      <label>
        Phone (last four digits)
        <input inputMode="numeric" maxLength={4} {...register('digits')} />
      </label>
      <label>
        Plan &amp; cycle
        <select {...register('offer')}>
          {offers.map((o, i) => (
            <option key={i} value={i}>
              {o.plan} · {o.cycle}
            </option>
          ))}
        </select>
      </label>
      <label>
        Status
        <select {...register('status')}>
          {accountStatuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </label>
      <label>
        Remark
        <select {...register('remark')}>
          {remarks.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label>
        Assigned to
        <select {...register('owner')}>
          {owners.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label>
        Seats used
        <input type="number" min="0" required {...register('used', { valueAsNumber: true })} />
      </label>
      <label>
        Total seats
        <input type="number" min="1" required {...register('seats', { valueAsNumber: true })} />
      </label>
      {Object.entries(errors).map(([key, error]) => (
        <p role="alert" key={key}>
          {error.message}
        </p>
      ))}
      <button className="ta-primary">Save changes</button>
    </form>
  );
}
export function AccountDialog({
  state,
  close,
  save,
  exportRow,
  toggle,
  selected,
}: {
  state: DialogState;
  close: () => void;
  save: (data: Omit<Account, 'id'>) => void;
  exportRow: (row: Account) => void;
  toggle: (row: Account) => void;
  selected: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const row = state.account;
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="ta-title">
      <div className="ta-between">
        <h2 id="ta-title">{state.mode === 'manage' ? 'Manage tenant' : row.name}</h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {state.mode === 'more' ? (
        <div className="ta-options">
          <button
            onClick={() => {
              toggle(state.account);
              close();
            }}
          >
            {selected ? 'Deselect' : 'Select'} tenant
          </button>
          <button
            onClick={() => {
              exportRow(state.account);
              close();
            }}
          >
            Export tenant CSV
          </button>
        </div>
      ) : state.mode === 'view' ? (
        <dl>
          <dt>Tenant ID</dt>
          <dd>
            {row.id} · •••• {row.digits}
          </dd>
          {row.details && (
            <>
              <dt>Primary contact</dt>
              <dd>{row.details.contact}</dd>
              <dt>Email address</dt>
              <dd>{row.details.email}</dd>
              <dt>GSTIN</dt>
              <dd>{row.details.gstin}</dd>
              <dt>Registered address</dt>
              <dd>
                {row.details.address}, {row.details.city}, {row.details.region}
              </dd>
              <dt>API access</dt>
              <dd>{row.details.apiAccess ? 'Enabled' : 'Disabled'}</dd>
            </>
          )}
          <dt>Status</dt>
          <dd>
            {row.status} · {row.remark}
          </dd>
          <dt>Plan</dt>
          <dd>
            {row.offer.plan} · {row.offer.cycle}
          </dd>
          <dt>Amount incl. GST</dt>
          <dd>₹{(row.offer.base + row.offer.tax).toFixed(2)}</dd>
          <dt>Seats used</dt>
          <dd>
            {row.used} / {row.seats}
          </dd>
          <dt>Wallet</dt>
          <dd>₹{row.wallet}</dd>
          <dt>Assigned to</dt>
          <dd>{row.owner}</dd>
        </dl>
      ) : (
        <Editor account={row} save={save} />
      )}
    </dialog>
  );
}
