import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { editTenantPath, tenantProfilePath } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { getTenantLogo } from './tenantLogo';
import type { Account } from './tenants.mock';
import type { DialogState } from './AccountDialog';

type Props = {
  rows: Account[];
  selected: string[];
  toggle: (rows: Account[]) => void;
  open: (state: DialogState) => void;
  onStatusChange: (row: Account, status: Account['status']) => void;
  exportRow: (row: Account) => void;
};
const money = (n: number, decimals = 0) =>
  '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: 2 });
function Seats({ row, grid = false }: { row: Account; grid?: boolean }) {
  const pct = Math.round((row.used / row.seats) * 100);
  return (
    <div className="ta-seats">
      <div className={grid ? 'ta-between' : ''}>
        {grid ? 'Seats ' : ''}
        {row.used} / {row.seats}{' '}
        {grid ? <span>{pct}% used</span> : '(' + pct + '%' + (pct === 100 ? ' Full' : '') + ')'}
      </div>
      <div className="ta-bar">
        <div style={{ width: pct + '%' }} />
      </div>
    </div>
  );
}
function Actions({
  row,
  open,
  isSelected,
  toggle,
  onStatusChange,
  exportRow,
  grid = false,
}: {
  row: Account;
  open: Props['open'];
  isSelected: boolean;
  toggle: Props['toggle'];
  onStatusChange: Props['onStatusChange'];
  exportRow: Props['exportRow'];
  grid?: boolean;
}) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  function toggleMenu(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (!menuOpen) {
      const rect = event.currentTarget.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 210);
    }
    setMenuOpen((prev) => !prev);
  }

  return (
    <div className="ta-actions">
      <button onClick={() => open({ mode: 'view', account: row })}>
        {grid ? 'View details' : 'View'}
      </button>
      <button onClick={() => open({ mode: 'manage', account: row })}>Manage</button>
      <div className="ta-more-wrap" ref={wrapRef}>
        <button
          type="button"
          className="ta-more-trigger"
          aria-label={'More actions for ' + row.name}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={toggleMenu}
        >
          <Icon name="more" />
        </button>
        {menuOpen && (
          <div
            className={openUp ? 'ta-more-menu up' : 'ta-more-menu'}
            role="menu"
            aria-label={'Actions for ' + row.name}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                void navigate(editTenantPath(row.id));
              }}
            >
              Edit tenant
            </button>
            {row.status !== 'Active' && (
              <button
                type="button"
                role="menuitem"
                className="ta-menu-active"
                onClick={() => {
                  setMenuOpen(false);
                  onStatusChange(row, 'Active');
                }}
              >
                Set Active
              </button>
            )}
            {row.status !== 'Inactive' && (
              <button
                type="button"
                role="menuitem"
                className="ta-menu-inactive"
                onClick={() => {
                  setMenuOpen(false);
                  onStatusChange(row, 'Inactive');
                }}
              >
                Set Inactive
              </button>
            )}
            <hr />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                toggle([row]);
              }}
            >
              {isSelected ? 'Deselect tenant' : 'Select tenant'}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                exportRow(row);
              }}
            >
              Export tenant CSV
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}
function Identity({ row, showAvatar = false }: { row: Account; showAvatar?: boolean }) {
  const logo = showAvatar ? getTenantLogo(row.id) : undefined;
  return (
    <Link
      className={showAvatar ? 'ta-tenant-link ta-tenant-identity' : 'ta-tenant-link'}
      to={tenantProfilePath(row.id)}
    >
      {showAvatar && (
        <span className="ta-logo-thumb" aria-hidden="true">
          {logo ? <img src={logo} alt="" /> : getInitials(row.name)}
        </span>
      )}
      <span>
        <strong>{row.name}</strong>
        <small>
          {row.id} · •••• {row.digits}
        </small>
      </span>
    </Link>
  );
}
function Status({ row }: { row: Account }) {
  return (
    <div className="ta-status">
      <span data-active={row.status === 'Active'}>{row.status}</span>
      <small>• {row.remark}</small>
    </div>
  );
}
export function AccountList({ rows, selected, toggle, open, onStatusChange, exportRow }: Props) {
  const navigate = useNavigate();
  const count = rows.filter((row) => selected.includes(row.id)).length;
  return (
    <div className="ta-box">
      <table aria-label="Tenant accounts">
        <thead>
          <tr>
            <th>
              <input
                type="checkbox"
                aria-label="Select current page"
                checked={count === rows.length}
                ref={(el) => {
                  if (el) el.indeterminate = count > 0 && count < rows.length;
                }}
                onChange={() => toggle(rows)}
              />
            </th>
            {[
              'Tenant / ID',
              'Status & Remark',
              'Plan & Cycle',
              'Amount (incl. GST)',
              'Seats Used',
              'Wallet',
              'Assigned To',
              'Actions',
            ].map((title) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              data-plan={row.offer.plan}
              aria-selected={selected.includes(row.id)}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, input, a')) return;
                void navigate(tenantProfilePath(row.id));
              }}
            >
              <td>
                <input
                  type="checkbox"
                  aria-label={'Select ' + row.name}
                  checked={selected.includes(row.id)}
                  onChange={() => toggle([row])}
                />
              </td>
              <th scope="row">
                <Identity row={row} showAvatar />
              </th>
              <td>
                <Status row={row} />
              </td>
              <td>
                {row.days ? (
                  <>
                    <span className="ta-badge">7-day Free Trial</span>
                    <small>{row.days} days left</small>
                  </>
                ) : (
                  <span className="ta-badge">
                    {row.offer.plan} • {row.offer.cycle}
                  </span>
                )}
              </td>
              <td data-label="Amount (incl. GST)">
                <strong>{money(row.offer.base + row.offer.tax, row.days ? 0 : 2)}</strong>
              </td>
              <td data-label="Seats used">
                <Seats row={row} />
              </td>
              <td data-label="Wallet">{money(row.wallet)}</td>
              <td data-label="Assigned to">{row.owner}</td>
              <td>
                <Actions
                  row={row}
                  open={open}
                  isSelected={selected.includes(row.id)}
                  toggle={toggle}
                  onStatusChange={onStatusChange}
                  exportRow={exportRow}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function AccountGrid({ rows, selected, toggle, open, onStatusChange, exportRow }: Props) {
  const navigate = useNavigate();
  return (
    <div className="ta-grid">
      {rows.map((row) => {
        const { offer } = row;
        const checked = selected.includes(row.id);
        return (
          <article
            className="ta-box"
            key={row.id}
            data-plan={offer.plan}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button, input, a')) return;
              void navigate(tenantProfilePath(row.id));
            }}
          >
            <div className="ta-identity">
              <button
                aria-pressed={checked}
                aria-label={'Select ' + row.name}
                onClick={() => toggle([row])}
              >
                {checked ? (
                  <Icon name="check" />
                ) : getTenantLogo(row.id) ? (
                  <img className="ta-logo-avatar-img" src={getTenantLogo(row.id)} alt="" />
                ) : (
                  getInitials(row.name)
                )}
              </button>
              <Identity row={row} />
            </div>
            <Status row={row} />
            <div className="ta-price">
              <div className="ta-between">
                <strong>{offer.plan}</strong>
                {row.days ? row.days + ' days left' : offer.cycle}
              </div>
              <div className="ta-between">
                <b>{money(offer.base + offer.tax, row.days ? 0 : 2)}</b>
                {row.days ? '7 days' : 'incl. GST'}
              </div>
              <small>
                {row.days
                  ? 'No charge during trial'
                  : money(offer.base) + ' + ' + money(offer.tax, 2) + ' GST (18%)'}
              </small>
            </div>
            <Seats row={row} grid />
            <div className="ta-between ta-owner">
              <Icon name="person" size={14} />
              {row.owner}
              <span>Wallet {money(row.wallet)}</span>
            </div>
            <Actions
              row={row}
              open={open}
              isSelected={checked}
              toggle={toggle}
              onStatusChange={onStatusChange}
              exportRow={exportRow}
              grid
            />
          </article>
        );
      })}
    </div>
  );
}
