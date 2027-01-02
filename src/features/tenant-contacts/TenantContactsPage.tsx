import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { paths, tenantProfilePath } from '../../app/paths';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { maskEmail, tenantProfiles } from '../tenants/tenantProfile.mock';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import './tenant-contacts.css';

type ContactType = 'Primary' | 'Billing' | 'Technical';
type ContactStatus = 'Active' | 'Inactive';

interface TenantContact {
  id: string;
  tenantId: string;
  tenantName: string;
  type: ContactType;
  firstName: string;
  lastName: string;
  email: string;
  dialCode: string;
  mobile: string;
  digits: string;
  status: ContactStatus;
}

function splitName(fullName: string): [string, string] {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return ['Admin', ''];
  if (parts.length === 1) return [parts[0]!, 'Admin'];
  return [parts[0]!, parts.slice(1).join(' ')];
}

function maskMobile(digits: string) {
  const tail = digits.slice(-4) || '0000';
  return `•••• ••${tail}`;
}

function exportContactsCsv(rows: TenantContact[]) {
  downloadCsv(
    [
      [
        'Contact ID',
        'Tenant ID',
        'Tenant Name',
        'Type',
        'First name',
        'Last name',
        'Email',
        'Mobile',
        'Status',
      ],
      ...rows.map((r) => [
        r.id,
        r.tenantId,
        r.tenantName,
        r.type,
        r.firstName,
        r.lastName,
        r.email,
        r.mobile ? `${r.dialCode} ${r.mobile}` : maskMobile(r.digits),
        r.status,
      ]),
    ],
    'tenant-contacts.csv',
  );
}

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

function ViewContactDialog({ contact, close }: { contact: TenantContact; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);
  const fullName = `${contact.firstName} ${contact.lastName}`.trim();
  const phoneDisplay = contact.mobile
    ? `${contact.dialCode} ${contact.mobile}`
    : maskMobile(contact.digits);

  return (
    <dialog ref={ref} className="tc-dialog" onCancel={close} aria-labelledby="tc-view-title">
      <div className="tc-dialog-head">
        <div>
          <h2 id="tc-view-title">{fullName || contact.id}</h2>
          <small style={{ color: 'var(--secondary)' }}>
            {contact.id} · {contact.tenantName} ({contact.tenantId})
          </small>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <dl className="tc-detail-grid">
        <div>
          <dt>Type</dt>
          <dd>
            <span className={`tc-pill ${contact.type.toLowerCase()}`}>{contact.type}</span>
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span className={`tc-pill ${contact.status.toLowerCase()}`}>{contact.status}</span>
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{contact.email || '—'}</dd>
        </div>
        <div>
          <dt>Mobile</dt>
          <dd>{phoneDisplay}</dd>
        </div>
      </dl>
      <div className="tc-dialog-foot">
        {contact.email && (
          <a className="tc-link-btn" href={`mailto:${contact.email}`}>
            Email
          </a>
        )}
        {contact.mobile && (
          <a className="tc-link-btn" href={`tel:${contact.dialCode}${contact.mobile}`}>
            Call
          </a>
        )}
        <Link
          className="tc-btn-primary tc-link-btn"
          to={tenantProfilePath(contact.tenantId)}
          state={{ from: { to: paths.tenantContacts, label: 'Tenant Contacts' } }}
        >
          View Tenant
        </Link>
      </div>
    </dialog>
  );
}

function ContactFormDialog({
  mode,
  initial,
  tenants,
  nextId,
  close,
  onSave,
}: {
  mode: 'create' | 'edit';
  initial?: TenantContact;
  tenants: { id: string; name: string; digits: string }[];
  nextId: string;
  close: () => void;
  onSave: (contact: TenantContact) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

  const [tenantId, setTenantId] = useState(initial?.tenantId ?? tenants[0]?.id ?? '');
  const [type, setType] = useState<ContactType>(initial?.type ?? 'Primary');
  const [firstName, setFirstName] = useState(initial?.firstName ?? '');
  const [lastName, setLastName] = useState(initial?.lastName ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [dialCode, setDialCode] = useState(initial?.dialCode ?? '+91');
  const [mobile, setMobile] = useState(initial?.mobile ?? '');
  const [status, setStatus] = useState<ContactStatus>(initial?.status ?? 'Active');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const tenant = tenants.find((t) => t.id === tenantId) ?? tenants[0];
    if (!tenant) return;
    const cleanMobile = mobile.replace(/\D/g, '').slice(0, 10);
    onSave({
      id: initial?.id ?? nextId,
      tenantId: tenant.id,
      tenantName: tenant.name,
      type,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      dialCode,
      mobile: cleanMobile,
      digits: cleanMobile.slice(-4) || tenant.digits,
      status,
    });
    close();
  }

  return (
    <dialog ref={ref} className="tc-dialog" onCancel={close} aria-labelledby="tc-form-title">
      <div className="tc-dialog-head">
        <h2 id="tc-form-title">
          {mode === 'edit' ? `Manage ${initial?.id}` : 'Add Tenant Contact'}
        </h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <form className="tc-form" onSubmit={handleSubmit}>
        <label>
          <span>Tenant</span>
          <select
            value={tenantId}
            disabled={mode === 'edit'}
            onChange={(e) => setTenantId(e.target.value)}
            required
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.id})
              </option>
            ))}
          </select>
        </label>
        <div className="tc-form-grid">
          <label>
            <span>First name</span>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </label>
          <label>
            <span>Last name</span>
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </label>
          <label>
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value as ContactType)}>
              <option value="Primary">Primary</option>
              <option value="Billing">Billing</option>
              <option value="Technical">Technical</option>
            </select>
          </label>
          <label>
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as ContactStatus)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
        </div>
        <label>
          <span>Email</span>
          <input
            type="email"
            required
            placeholder="owner@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <div className="tc-form-grid">
          <label>
            <span>Code</span>
            <select value={dialCode} onChange={(e) => setDialCode(e.target.value)}>
              {['+91', '+1', '+44', '+61', '+971'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Mobile (10 digits)</span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876543210"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </label>
        </div>
        <div className="tc-dialog-foot">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="tc-btn-primary">
            {mode === 'edit' ? 'Save Changes' : 'Add Contact'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function TenantContactsPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data: tenants, isLoading, error, refetch } = useTenantAccounts();

  const [overrides, setOverrides] = useState<Record<string, TenantContact>>({});
  const [added, setAdded] = useState<TenantContact[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [viewTarget, setViewTarget] = useState<TenantContact | null>(null);
  const [editTarget, setEditTarget] = useState<TenantContact | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [revealedCells, setRevealedCells] = useState<Record<string, boolean>>({});
  const pageSize = 10;

  function toggleReveal(key: string) {
    setRevealedCells((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const baseContacts = useMemo<TenantContact[]>(() => {
    return tenants.map((account, idx) => {
      const seed = tenantProfiles[account.id];
      const rawContact = account.details?.contact ?? seed?.contactName ?? `${account.name} Admin`;
      const [firstName, lastName] = splitName(rawContact);
      const rawMobile = account.details?.mobile ?? '';
      const cleanMobile = /^\d{10}$/.test(rawMobile) ? rawMobile : '';
      return {
        id: `C-T${String(idx + 1).padStart(2, '0')}`,
        tenantId: account.id,
        tenantName: account.name,
        type: 'Primary',
        firstName,
        lastName,
        email: account.details?.email ?? seed?.emailFull ?? seed?.email ?? '',
        dialCode: account.details?.dialCode ?? '+91',
        mobile: cleanMobile || account.digits.padStart(10, '9'),
        digits: account.digits,
        status: account.status === 'Active' ? 'Active' : 'Inactive',
      };
    });
  }, [tenants]);

  const contacts = useMemo(
    () => [...added, ...baseContacts.map((contact) => overrides[contact.id] ?? contact)],
    [added, baseContacts, overrides],
  );

  if (isLoading) return <Loading />;
  if (error) return <Failure error={error} retry={() => void refetch()} />;

  const filtered = contacts.filter((c) => {
    const haystack = [
      c.id,
      c.tenantId,
      c.tenantName,
      c.firstName,
      c.lastName,
      c.email,
      c.mobile,
      c.digits,
    ]
      .join(' ')
      .toLowerCase();
    return (
      [globalSearch, query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!statusFilter || c.status === statusFilter) &&
      (!typeFilter || c.type === typeFilter)
    );
  });

  const nextId = `C-T${String(contacts.length + 1).padStart(2, '0')}`;
  const activeCount = contacts.filter((c) => c.status === 'Active').length;
  const primaryCount = contacts.filter((c) => c.type === 'Primary').length;
  const billingCount = contacts.filter((c) => c.type === 'Billing').length;
  const technicalCount = contacts.filter((c) => c.type === 'Technical').length;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);
  const chosen = filtered.filter((c) => selected.includes(c.id));
  const allVisibleSelected = visible.length > 0 && visible.every((c) => selected.includes(c.id));

  function toggleAllVisible() {
    const ids = visible.map((c) => c.id);
    setSelected((prev) =>
      allVisibleSelected ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])],
    );
  }

  function resetFilters() {
    setQuery('');
    setStatusFilter('');
    setTypeFilter('');
    setPage(1);
    setSelected([]);
  }

  function getInitials(name: string) {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('');
  }

  return (
    <div className="tc">
      <PageHeader
        title="Tenant Contacts"
        backTo={paths.tenants}
        backLabel="Back to Tenants"
        badge={<span className="tc-count-badge">{contacts.length} contacts</span>}
        breadcrumbs={[
          { label: 'Dashboard', to: paths.dashboard },
          { label: 'Tenants', to: paths.tenants },
          { label: 'Tenant Contacts' },
        ]}
        actions={
          <div className="tc-header-actions">
            <button
              type="button"
              className="tc-btn-primary"
              disabled={!tenants.length}
              onClick={() => setShowAdd(true)}
            >
              <Icon name="plus" size={15} />
              Add Contact
            </button>
            <button
              type="button"
              onClick={() => exportContactsCsv(chosen.length ? chosen : filtered)}
            >
              <Icon name="download" size={15} />
              Export CSV{chosen.length ? ` (${chosen.length})` : ''}
            </button>
          </div>
        }
      />

      <div className="tc-card tc-totals" role="group" aria-label="Contact summary filters">
        <button type="button" aria-pressed={!statusFilter && !typeFilter} onClick={resetFilters}>
          All contacts <b>{contacts.length}</b>
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === 'Active' && !typeFilter}
          onClick={() => {
            setStatusFilter(statusFilter === 'Active' ? '' : 'Active');
            setTypeFilter('');
            setPage(1);
          }}
        >
          <i className="tc-dot-active" /> Active <b>{activeCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={typeFilter === 'Primary'}
          onClick={() => {
            setTypeFilter(typeFilter === 'Primary' ? '' : 'Primary');
            setPage(1);
          }}
        >
          <i className="tc-dot-primary" /> Primary <b>{primaryCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={typeFilter === 'Billing'}
          onClick={() => {
            setTypeFilter(typeFilter === 'Billing' ? '' : 'Billing');
            setPage(1);
          }}
        >
          <i className="tc-dot-billing" /> Billing <b>{billingCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={typeFilter === 'Technical'}
          onClick={() => {
            setTypeFilter(typeFilter === 'Technical' ? '' : 'Technical');
            setPage(1);
          }}
        >
          <i className="tc-dot-technical" /> Technical <b>{technicalCount}</b>
        </button>
      </div>

      <form
        className="tc-card tc-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
      >
        <label className="tc-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            aria-label="Search records"
            placeholder="Search name, ID, tenant or email"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          aria-label="All statuses"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select
          aria-label="All types"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All types</option>
          <option value="Primary">Primary</option>
          <option value="Billing">Billing</option>
          <option value="Technical">Technical</option>
        </select>
        <button type="submit" className="tc-btn-primary">
          Apply
        </button>
        <button type="button" onClick={resetFilters}>
          Reset
        </button>
      </form>

      <section className="tc-card">
        {visible.length ? (
          <div className="tc-table-wrap">
            <table aria-label="Tenant contacts">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select current page"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th>Contact ID</th>
                  <th>Tenant</th>
                  <th>Type</th>
                  <th>First name</th>
                  <th>Last name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((contact) => (
                  <tr key={contact.id} aria-selected={selected.includes(contact.id)}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${contact.id}`}
                        checked={selected.includes(contact.id)}
                        onChange={() =>
                          setSelected((prev) =>
                            prev.includes(contact.id)
                              ? prev.filter((id) => id !== contact.id)
                              : [...prev, contact.id],
                          )
                        }
                      />
                    </td>
                    <td>
                      <strong>{contact.id}</strong>
                    </td>
                    <td>
                      <Link
                        className="tc-tenant-cell"
                        to={tenantProfilePath(contact.tenantId)}
                        state={{ from: { to: paths.tenantContacts, label: 'Tenant Contacts' } }}
                      >
                        <span className={`tc-avatar ${contact.type.toLowerCase()}`}>
                          {getInitials(contact.tenantName)}
                        </span>
                        <span>
                          <strong>{contact.tenantName}</strong>
                          <small>{contact.tenantId}</small>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className={`tc-pill ${contact.type.toLowerCase()}`}>
                        {contact.type}
                      </span>
                    </td>
                    <td>{contact.firstName || '—'}</td>
                    <td>{contact.lastName || '—'}</td>
                    <td>
                      {contact.email ? (
                        <span className="tc-secret-cell">
                          <span>
                            {revealedCells[`${contact.id}:email`]
                              ? contact.email
                              : maskEmail(contact.email)}
                          </span>
                          <button
                            type="button"
                            className="tc-eye-btn"
                            aria-label={
                              revealedCells[`${contact.id}:email`]
                                ? `Hide email for ${contact.firstName}`
                                : `Show email for ${contact.firstName}`
                            }
                            aria-pressed={Boolean(revealedCells[`${contact.id}:email`])}
                            title={
                              revealedCells[`${contact.id}:email`] ? 'Hide email' : 'Show email'
                            }
                            onClick={() => toggleReveal(`${contact.id}:email`)}
                          >
                            <Icon
                              name={revealedCells[`${contact.id}:email`] ? 'eyeOff' : 'eye'}
                              size={14}
                            />
                          </button>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <span className="tc-secret-cell">
                        <span>
                          {revealedCells[`${contact.id}:mobile`]
                            ? contact.mobile
                              ? `${contact.dialCode} ${contact.mobile}`
                              : maskMobile(contact.digits)
                            : maskMobile(contact.digits)}
                        </span>
                        <button
                          type="button"
                          className="tc-eye-btn"
                          aria-label={
                            revealedCells[`${contact.id}:mobile`]
                              ? `Hide mobile for ${contact.firstName}`
                              : `Show mobile for ${contact.firstName}`
                          }
                          aria-pressed={Boolean(revealedCells[`${contact.id}:mobile`])}
                          title={
                            revealedCells[`${contact.id}:mobile`] ? 'Hide mobile' : 'Show mobile'
                          }
                          onClick={() => toggleReveal(`${contact.id}:mobile`)}
                        >
                          <Icon
                            name={revealedCells[`${contact.id}:mobile`] ? 'eyeOff' : 'eye'}
                            size={14}
                          />
                        </button>
                      </span>
                    </td>
                    <td>
                      <span className={`tc-status ${contact.status.toLowerCase()}`}>
                        {contact.status}
                      </span>
                    </td>
                    <td>
                      <div className="tc-row-actions">
                        <button type="button" onClick={() => setViewTarget(contact)}>
                          View
                        </button>
                        <button type="button" onClick={() => setEditTarget(contact)}>
                          Manage
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="tc-empty">
            {contacts.length ? 'No contacts match your filters.' : 'No tenant contacts found yet.'}
          </p>
        )}
        <div className="tc-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} contacts
          </span>
          <div className="tc-pages">
            <button
              type="button"
              aria-label="First page"
              disabled={currentPage === 1}
              onClick={() => setPage(1)}
            >
              «
            </button>
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                aria-current={n === currentPage ? 'page' : undefined}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
            <button
              type="button"
              aria-label="Last page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(totalPages)}
            >
              »
            </button>
          </div>
          <span>
            Page {currentPage} of {totalPages} · {pageSize} per page
          </span>
        </div>
      </section>

      {viewTarget && <ViewContactDialog contact={viewTarget} close={() => setViewTarget(null)} />}

      {editTarget && (
        <ContactFormDialog
          mode="edit"
          initial={editTarget}
          tenants={tenants.map((t) => ({ id: t.id, name: t.name, digits: t.digits }))}
          nextId={nextId}
          close={() => setEditTarget(null)}
          onSave={(updated) => {
            if (added.some((c) => c.id === updated.id)) {
              setAdded((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            } else {
              setOverrides((prev) => ({ ...prev, [updated.id]: updated }));
            }
          }}
        />
      )}

      {showAdd && (
        <ContactFormDialog
          mode="create"
          tenants={tenants.map((t) => ({ id: t.id, name: t.name, digits: t.digits }))}
          nextId={nextId}
          close={() => setShowAdd(false)}
          onSave={(created) => setAdded((prev) => [created, ...prev])}
        />
      )}
    </div>
  );
}
