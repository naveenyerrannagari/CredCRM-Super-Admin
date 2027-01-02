import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { downloadCsv } from '../../shared/downloadCsv';
import { planVersionLabel, planVersions, resetPeriods } from './planFeatures.mock';
import type { PlanFeatureItem, ResetPeriod } from './planFeatures.types';
import { usePlanFeatures } from './usePlanFeatures';
import './plan-features.css';

const pageSize = 10;

function formatNum(value: number | null) {
  return value === null ? '—' : String(value);
}

function exportFeaturesCsv(rows: PlanFeatureItem[]) {
  downloadCsv(
    [
      [
        'Feature ID',
        'Plan version',
        'Plan',
        'Feature',
        'Enabled',
        'Limit',
        'Included credits',
        'Per operation',
        'Reset period',
      ],
      ...rows.map((r) => [
        r.id,
        r.planVersion,
        planVersionLabel[r.planVersion] ?? r.planVersion,
        r.feature,
        r.enabled ? 'Yes' : 'No',
        r.limit ?? '',
        r.includedCredits ?? '',
        r.perOperation ?? '',
        r.resetPeriod,
      ]),
    ],
    'plan-features.csv',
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

function ViewFeatureDialog({
  item,
  close,
  onEdit,
}: {
  item: PlanFeatureItem;
  close: () => void;
  onEdit: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

  return (
    <dialog ref={ref} className="pf-dialog" onCancel={close} aria-labelledby="pf-view-title">
      <div className="pf-dialog-head">
        <div>
          <h2 id="pf-view-title">{item.feature}</h2>
          <small style={{ color: 'var(--secondary)' }}>
            {item.planVersion} · {planVersionLabel[item.planVersion] ?? 'Custom'}
          </small>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <dl className="pf-detail-grid">
        <div>
          <dt>Feature ID</dt>
          <dd>{item.id}</dd>
        </div>
        <div>
          <dt>Enabled</dt>
          <dd>
            <span className={item.enabled ? 'pf-pill yes' : 'pf-pill no'}>
              {item.enabled ? 'Yes' : 'No'}
            </span>
          </dd>
        </div>
        <div>
          <dt>Limit</dt>
          <dd>{formatNum(item.limit)}</dd>
        </div>
        <div>
          <dt>Included credits</dt>
          <dd>{formatNum(item.includedCredits)}</dd>
        </div>
        <div>
          <dt>Per operation</dt>
          <dd>{formatNum(item.perOperation)}</dd>
        </div>
        <div>
          <dt>Reset period</dt>
          <dd>{item.resetPeriod}</dd>
        </div>
      </dl>
      <div className="pf-dialog-foot">
        <button type="button" onClick={close}>
          Close
        </button>
        <button
          type="button"
          className="pf-btn-primary"
          onClick={() => {
            close();
            onEdit();
          }}
        >
          Manage Feature
        </button>
      </div>
    </dialog>
  );
}

function FeatureFormDialog({
  mode,
  initial,
  close,
  onSave,
}: {
  mode: 'create' | 'edit';
  initial?: PlanFeatureItem;
  close: () => void;
  onSave: (values: Omit<PlanFeatureItem, 'id'>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useSafeModal(ref);

  const [planVersion, setPlanVersion] = useState<string>(initial?.planVersion ?? planVersions[0]!);
  const [feature, setFeature] = useState(initial?.feature ?? '');
  const [enabled, setEnabled] = useState(initial?.enabled ?? true);
  const [limit, setLimit] = useState(
    initial?.limit !== null && initial?.limit !== undefined ? String(initial.limit) : '',
  );
  const [includedCredits, setIncludedCredits] = useState(
    initial?.includedCredits !== null && initial?.includedCredits !== undefined
      ? String(initial.includedCredits)
      : '',
  );
  const [perOperation, setPerOperation] = useState(
    initial?.perOperation !== null && initial?.perOperation !== undefined
      ? String(initial.perOperation)
      : '',
  );
  const [resetPeriod, setResetPeriod] = useState<ResetPeriod>(
    initial?.resetPeriod ?? 'SUBSCRIPTION_PERIOD',
  );

  function parseOptionalNumber(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!feature.trim()) return;
    onSave({
      planVersion,
      feature: feature.trim(),
      enabled,
      limit: parseOptionalNumber(limit),
      includedCredits: parseOptionalNumber(includedCredits),
      perOperation: parseOptionalNumber(perOperation),
      resetPeriod,
    });
    close();
  }

  return (
    <dialog ref={ref} className="pf-dialog" onCancel={close} aria-labelledby="pf-form-title">
      <div className="pf-dialog-head">
        <h2 id="pf-form-title">{mode === 'edit' ? `Manage ${initial?.feature}` : 'Add Feature'}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <form className="pf-form" onSubmit={handleSubmit}>
        <div className="pf-form-grid">
          <label>
            <span>Plan version</span>
            <select value={planVersion} onChange={(e) => setPlanVersion(e.target.value)}>
              {planVersions.map((pv) => (
                <option key={pv} value={pv}>
                  {pv} ({planVersionLabel[pv]})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Reset period</span>
            <select
              value={resetPeriod}
              onChange={(e) => setResetPeriod(e.target.value as ResetPeriod)}
            >
              {resetPeriods.map((rp) => (
                <option key={rp} value={rp}>
                  {rp}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          <span>Feature name</span>
          <input
            type="text"
            required
            placeholder="e.g. Employee seats, Lead creation, Bureau checks"
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
          />
        </label>

        <div className="pf-form-grid">
          <label>
            <span>Limit (optional)</span>
            <input
              type="number"
              min="0"
              placeholder="—"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </label>
          <label>
            <span>Included credits (optional)</span>
            <input
              type="number"
              min="0"
              placeholder="—"
              value={includedCredits}
              onChange={(e) => setIncludedCredits(e.target.value)}
            />
          </label>
          <label>
            <span>Per operation (optional)</span>
            <input
              type="number"
              min="0"
              placeholder="—"
              value={perOperation}
              onChange={(e) => setPerOperation(e.target.value)}
            />
          </label>
          <label className="pf-check-row" style={{ alignSelf: 'end', paddingBottom: 8 }}>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>Feature enabled</span>
          </label>
        </div>

        <div className="pf-dialog-foot">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="pf-btn-primary">
            {mode === 'edit' ? 'Save Changes' : 'Add Feature'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function PlanFeaturesPage() {
  const { search: globalSearch } = useOutletContext<{ search: string }>();
  const { data: features, addFeature, updateFeature, toggleEnabled } = usePlanFeatures();

  const [query, setQuery] = useState('');
  const [versionFilter, setVersionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [viewTarget, setViewTarget] = useState<PlanFeatureItem | null>(null);
  const [editTarget, setEditTarget] = useState<PlanFeatureItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const filtered = features.filter((item) => {
    const haystack = [
      item.id,
      item.planVersion,
      planVersionLabel[item.planVersion] ?? '',
      item.feature,
      item.resetPeriod,
    ]
      .join(' ')
      .toLowerCase();
    const matchesStatus =
      !statusFilter ||
      (statusFilter === 'Enabled' && item.enabled) ||
      (statusFilter === 'Disabled' && !item.enabled);
    return (
      [globalSearch, query].every((term) => haystack.includes(term.trim().toLowerCase())) &&
      (!versionFilter || item.planVersion === versionFilter) &&
      matchesStatus
    );
  });

  const enabledCount = features.filter((f) => f.enabled).length;
  const basicCount = features.filter((f) => f.planVersion === 'PV-BASIC-1').length;
  const premiumCount = features.filter((f) => f.planVersion === 'PV-PREMIUM-1').length;
  const proCount = features.filter((f) => f.planVersion === 'PV-PRO-1').length;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  function resetFilters() {
    setQuery('');
    setVersionFilter('');
    setStatusFilter('');
    setPage(1);
  }

  return (
    <div className="pf">
      <PageHeader
        title="Plan Features"
        backTo={paths.plans}
        backLabel="Back to Plans & Pricing"
        badge={<span className="pf-count-badge">{features.length} features</span>}
        breadcrumbs={[
          { label: 'Dashboard', to: paths.dashboard },
          { label: 'Plans & Pricing', to: paths.plans },
          { label: 'Plan Features' },
        ]}
        actions={
          <div className="pf-header-actions">
            <button type="button" className="pf-btn-primary" onClick={() => setShowAdd(true)}>
              <Icon name="plus" size={15} />
              Add Feature
            </button>
            <button type="button" onClick={() => exportFeaturesCsv(filtered)}>
              <Icon name="download" size={15} />
              Export CSV
            </button>
          </div>
        }
      />

      <div className="pf-card pf-totals" role="group" aria-label="Plan feature summary filters">
        <button type="button" aria-pressed={!versionFilter && !statusFilter} onClick={resetFilters}>
          All features <b>{features.length}</b>
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === 'Enabled' && !versionFilter}
          onClick={() => {
            setStatusFilter(statusFilter === 'Enabled' ? '' : 'Enabled');
            setVersionFilter('');
            setPage(1);
          }}
        >
          <i className="pf-dot-enabled" /> Enabled <b>{enabledCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={versionFilter === 'PV-BASIC-1'}
          onClick={() => {
            setVersionFilter(versionFilter === 'PV-BASIC-1' ? '' : 'PV-BASIC-1');
            setPage(1);
          }}
        >
          <i className="pf-dot-basic" /> Basic <b>{basicCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={versionFilter === 'PV-PREMIUM-1'}
          onClick={() => {
            setVersionFilter(versionFilter === 'PV-PREMIUM-1' ? '' : 'PV-PREMIUM-1');
            setPage(1);
          }}
        >
          <i className="pf-dot-premium" /> Premium <b>{premiumCount}</b>
        </button>
        <button
          type="button"
          aria-pressed={versionFilter === 'PV-PRO-1'}
          onClick={() => {
            setVersionFilter(versionFilter === 'PV-PRO-1' ? '' : 'PV-PRO-1');
            setPage(1);
          }}
        >
          <i className="pf-dot-pro" /> Professional <b>{proCount}</b>
        </button>
      </div>

      <form
        className="pf-card pf-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
      >
        <label className="pf-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            aria-label="Search records"
            placeholder="Search feature or plan version..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          aria-label="All plan versions"
          value={versionFilter}
          onChange={(e) => {
            setVersionFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All plan versions</option>
          {planVersions.map((pv) => (
            <option key={pv} value={pv}>
              {pv} ({planVersionLabel[pv]})
            </option>
          ))}
        </select>
        <select
          aria-label="All statuses"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="Enabled">Enabled</option>
          <option value="Disabled">Disabled</option>
        </select>
        <button type="submit" className="pf-btn-primary">
          Apply
        </button>
        <button type="button" onClick={resetFilters}>
          Reset
        </button>
      </form>

      <section className="pf-card">
        {visible.length ? (
          <div className="pf-table-wrap">
            <table aria-label="Plan features">
              <thead>
                <tr>
                  <th>Plan version</th>
                  <th>Feature</th>
                  <th>Enabled</th>
                  <th>Limit</th>
                  <th>Included credits</th>
                  <th>Per operation</th>
                  <th>Reset period</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="pf-version">
                        {item.planVersion}
                        <small>{planVersionLabel[item.planVersion] ?? 'Custom'}</small>
                      </span>
                    </td>
                    <td>{item.feature}</td>
                    <td>
                      <button
                        type="button"
                        className={item.enabled ? 'pf-pill yes' : 'pf-pill no'}
                        title="Click to toggle enabled state"
                        onClick={() => toggleEnabled(item.id)}
                      >
                        {item.enabled ? 'Yes' : 'No'}
                      </button>
                    </td>
                    <td>{formatNum(item.limit)}</td>
                    <td>{formatNum(item.includedCredits)}</td>
                    <td>{formatNum(item.perOperation)}</td>
                    <td>
                      <span className="pf-reset">{item.resetPeriod}</span>
                    </td>
                    <td>
                      <div className="pf-row-actions">
                        <button type="button" onClick={() => setViewTarget(item)}>
                          View
                        </button>
                        <button type="button" onClick={() => setEditTarget(item)}>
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
          <p className="pf-empty">No plan features match your filters.</p>
        )}
        <div className="pf-foot">
          <span aria-live="polite">
            Showing {filtered.length ? startIdx + 1 : 0}–
            {Math.min(filtered.length, startIdx + pageSize)} of {filtered.length} features
          </span>
          <div className="pf-pages">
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

      {viewTarget && (
        <ViewFeatureDialog
          item={viewTarget}
          close={() => setViewTarget(null)}
          onEdit={() => setEditTarget(viewTarget)}
        />
      )}

      {editTarget && (
        <FeatureFormDialog
          mode="edit"
          initial={editTarget}
          close={() => setEditTarget(null)}
          onSave={(values) => updateFeature(editTarget.id, values)}
        />
      )}

      {showAdd && (
        <FeatureFormDialog
          mode="create"
          close={() => setShowAdd(false)}
          onSave={(values) => addFeature(values)}
        />
      )}
    </div>
  );
}
