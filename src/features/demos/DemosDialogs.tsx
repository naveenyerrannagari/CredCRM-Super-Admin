import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { env } from '../../config/env';
import { RequestError } from '../../shared/api/errors';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import { demoIntents, demoReps, demoStatuses } from './demos.mock';
import type { ConversionIntent, DemoItem, DemoStatus } from './demos.types';
import { useScheduleDemo } from './useDemos';

const paidPlans = [
  { name: 'Basic', monthly: 588.82, yearly: 5888.2 },
  { name: 'Premium', monthly: 1178.82, yearly: 11788.2 },
  { name: 'Professional', monthly: 1768.82, yearly: 17688.2 },
] as const;

const formatInr = (value: number) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function useSafeModal(ref: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, [ref]);
}

export function ScheduleDemoDialog({
  nextId,
  close,
  onCreate,
}: {
  nextId: string;
  close: () => void;
  onCreate: (demo: DemoItem) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);
  const { data: accounts } = useTenantAccounts();
  const scheduleMutation = useScheduleDemo();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [tenantId, setTenantId] = useState(accounts[0]?.id ?? '');
  const [date, setDate] = useState(env.VITE_DATA_SOURCE === 'api' ? todayIso : '2026-12-28');
  const [time, setTime] = useState('11:00 AM');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>(demoReps[0]);
  const [remarks, setRemarks] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selected = accounts.find((a) => a.id === tenantId) ?? accounts[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (scheduleMutation.isPending) return;
    if (!selected) {
      setErrorMsg('Please select a tenant account.');
      return;
    }
    setErrorMsg('');
    if (env.VITE_DATA_SOURCE === 'api') {
      try {
        const created = await scheduleMutation.mutateAsync({
          tenantId: selected.id,
          date,
          time,
          assignedTo,
          ...(contactName.trim() ? { contactName: contactName.trim() } : {}),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
        });
        onCreate(created);
        close();
      } catch (err) {
        setErrorMsg(
          err instanceof RequestError ? err.message : 'Unable to schedule demo. Please try again.',
        );
      }
      return;
    }
    onCreate({
      id: nextId,
      tenantId: selected.id,
      businessName: selected.name,
      referenceId: `#${selected.id.slice(-4)}`,
      date,
      time,
      contactName: contactName.trim() || 'Primary Contact',
      phone: phone.trim() || `+91 980000${selected.digits}`,
      assignedTo,
      status: 'Booked',
      intent: 'Pending Demo',
      remarks: remarks.trim() || 'Product walkthrough scheduled',
    });
    close();
  }

  return (
    <dialog ref={ref} className="dm-dialog" onCancel={close} aria-labelledby="dm-sched-title">
      <div className="dm-dialog-head">
        <h2 id="dm-sched-title">Schedule Demo</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <form className="dm-form" onSubmit={(e) => void handleSubmit(e)}>
        {errorMsg && (
          <p role="alert" style={{ color: '#b42318', margin: 0, fontSize: '13px' }}>
            {errorMsg}
          </p>
        )}
        <label>
          <span>Tenant account</span>
          <select value={selected?.id ?? ''} onChange={(e) => setTenantId(e.target.value)} required>
            {!accounts.length && <option value="">No tenants available</option>}
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.id})
              </option>
            ))}
          </select>
        </label>
        <div className="dm-form-grid">
          <label>
            <span>Demo date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            <span>Time slot</span>
            <select value={time} onChange={(e) => setTime(e.target.value)}>
              {['10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:30 PM', '04:30 PM'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Contact name</span>
            <input
              type="text"
              placeholder="e.g. Deepak Kumar"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
          </label>
          <label>
            <span>Phone</span>
            <input
              type="tel"
              placeholder="+91 98XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
        <label>
          <span>Assign rep</span>
          <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
            {demoReps.map((rep) => (
              <option key={rep} value={rep}>
                {rep}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Remarks / Notes</span>
          <input
            type="text"
            placeholder="Walkthrough goals or requested modules"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </label>
        <div className="dm-dialog-foot">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="dm-btn-primary" disabled={scheduleMutation.isPending}>
            {scheduleMutation.isPending ? 'Scheduling…' : 'Schedule Demo'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function DemoDetailsDialog({
  item,
  close,
  onUpdate,
}: {
  item: DemoItem;
  close: () => void;
  onUpdate: (patch: Partial<DemoItem>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

  const [status, setStatus] = useState<DemoStatus>(item.status);
  const [intent, setIntent] = useState<ConversionIntent>(item.intent);
  const [assignedTo, setAssignedTo] = useState(item.assignedTo);
  const [remarks, setRemarks] = useState(item.remarks);

  return (
    <dialog ref={ref} className="dm-dialog" onCancel={close} aria-labelledby="dm-detail-title">
      <div className="dm-dialog-head">
        <div>
          <h2 id="dm-detail-title">{item.businessName}</h2>
          <small className="dm-muted">
            {item.referenceId} · {item.contactName} ({item.phone})
          </small>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>

      <form
        className="dm-form"
        onSubmit={(e) => {
          e.preventDefault();
          onUpdate({ status, intent, assignedTo, remarks });
          close();
        }}
      >
        <div className="dm-form-grid">
          <label>
            <span>Demo status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as DemoStatus)}>
              {demoStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Conversion intent</span>
            <select value={intent} onChange={(e) => setIntent(e.target.value as ConversionIntent)}>
              {demoIntents.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <span>Assigned rep</span>
          <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
            {demoReps.map((rep) => (
              <option key={rep} value={rep}>
                {rep}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Remarks / Notes</span>
          <input type="text" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </label>
        <div className="dm-dialog-foot">
          <Link
            className="dm-link-outline"
            to={tenantProfilePath(item.tenantId)}
            state={{ from: { to: paths.demos, label: 'Demos' } }}
          >
            View Tenant Profile
          </Link>
          <button type="submit" className="dm-btn-primary">
            Save Updates
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ConvertDemoDialog({
  item,
  close,
  onConfirm,
}: {
  item: DemoItem;
  close: () => void;
  onConfirm: (plan: string, cycle: 'Monthly' | 'Yearly') => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

  const [plan, setPlan] = useState<string>('Premium');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const planObj = paidPlans.find((p) => p.name === plan) ?? paidPlans[0];
  const total = cycle === 'Yearly' ? planObj.yearly : planObj.monthly;

  return (
    <dialog ref={ref} className="dm-dialog" onCancel={close} aria-labelledby="dm-conv-title">
      <div className="dm-dialog-head">
        <h2 id="dm-conv-title">Convert to Plan · {item.businessName}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <div className="dm-form-grid">
        <label>
          <span>Select plan</span>
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            {paidPlans.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Billing cycle</span>
          <select value={cycle} onChange={(e) => setCycle(e.target.value as 'Monthly' | 'Yearly')}>
            <option value="Monthly">Monthly</option>
            <option value="Yearly">Yearly</option>
          </select>
        </label>
      </div>
      <div className="dm-total-box">
        <span>Total incl. 18% GST</span>
        <strong>{formatInr(total)}</strong>
      </div>
      <div className="dm-dialog-foot">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="dm-btn-primary"
          onClick={() => {
            onConfirm(plan, cycle);
            close();
          }}
        >
          Confirm Conversion
        </button>
      </div>
    </dialog>
  );
}
