import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useMatch } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { endSession, getSessionUser } from '../features/auth/session';
import { paths } from '../app/paths';
import { Icon } from '../shared/components/Icon';
import './admin.css';

const profile = { name: 'Arjun Mehta', initials: 'RS', role: 'Super Admin', notifications: 3 };
function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return profile.initials;
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
function Sidebar({
  logout,
  onNavigate,
  onClose,
}: {
  logout: () => void;
  onNavigate: () => void;
  onClose: () => void;
}) {
  const location = useLocation();
  const originTo = (location.state as { from?: { to: string } } | null)?.from?.to;
  const isTenantProfile =
    location.pathname.startsWith(paths.tenants + '/') && location.pathname !== paths.addTenant;
  const activeFor =
    (target: string) =>
    ({ isActive }: { isActive: boolean }) =>
      isTenantProfile && originTo
        ? originTo === target
          ? 'active'
          : ''
        : isActive
          ? 'active'
          : '';
  return (
    <aside id="sidebar">
      <div className="admin-brand">
        <svg width="32" height="36" viewBox="0 0 32 36" aria-hidden="true">
          <path
            fill="#4084ed"
            fillRule="evenodd"
            d="M16 0L32 9V27L16 36 0 27V9ZM16 10L9 14V22L16 26 23 22V14Z"
          />
          <path fill="#6baaff" d="M0 9L16 0 32 9 23 14 16 10 9 14Z" />
          <path fill="#245ac1" d="M0 27L9 22 16 26 23 22 32 27 16 36Z" />
        </svg>
        <div>
          <strong>CRED CRM</strong>
          <small>SUPER ADMIN</small>
        </div>
        <button
          type="button"
          className="admin-drawer-close"
          aria-label="Close navigation"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <nav aria-label="Main">
        <NavLink to={paths.dashboard} onClick={onNavigate} end>
          <Icon name="grid" size={18} />
          Dashboard
        </NavLink>
        <NavLink to={paths.tenants} onClick={onNavigate} className={activeFor(paths.tenants)}>
          <Icon name="building" size={18} />
          Tenants
        </NavLink>
        <NavLink
          to={paths.tenantContacts}
          onClick={onNavigate}
          className={activeFor(paths.tenantContacts)}
        >
          <Icon name="person" size={18} />
          Tenant Contacts
        </NavLink>
        <NavLink to={paths.demos} onClick={onNavigate} className={activeFor(paths.demos)}>
          <Icon name="calendar" size={18} />
          Demos
        </NavLink>
        <small>SUBSCRIPTIONS</small>
        <NavLink
          to={paths.subscriptions}
          onClick={onNavigate}
          className={activeFor(paths.subscriptions)}
        >
          <Icon name="card" size={18} />
          Subscriptions
        </NavLink>
        <NavLink to={paths.plans} onClick={onNavigate} className={activeFor(paths.plans)}>
          <Icon name="layers" size={18} />
          Plans &amp; Pricing
        </NavLink>
        <NavLink
          to={paths.planFeatures}
          onClick={onNavigate}
          className={activeFor(paths.planFeatures)}
        >
          <Icon name="grid" size={18} />
          Plan Features
        </NavLink>
        <NavLink to={paths.renewals} onClick={onNavigate} className={activeFor(paths.renewals)}>
          <Icon name="history" size={18} />
          Renewals
        </NavLink>
        <NavLink to={paths.billing} onClick={onNavigate} className={activeFor(paths.billing)}>
          <Icon name="bill" size={18} />
          Billing &amp; Invoices
        </NavLink>
        <small>ADMINISTRATION</small>
        <NavLink
          to={paths.activityLogs}
          onClick={onNavigate}
          className={activeFor(paths.activityLogs)}
        >
          <Icon name="history" size={18} />
          Audit Logs
        </NavLink>
        <div className="admin-bottom">
          <button onClick={logout}>
            <Icon name="logout" size={18} />
            Log out
          </button>
        </div>
      </nav>
    </aside>
  );
}
function Header({
  toggle,
  search,
  onSearch,
  logout,
}: {
  toggle: () => void;
  search: string;
  onSearch: (value: string) => void;
  logout: () => void;
}) {
  const { pathname } = useLocation();
  const profileRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (profileRef.current) profileRef.current.open = false;
  }, [pathname]);
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (profileRef.current?.open && !profileRef.current.contains(event.target as Node)) {
        profileRef.current.open = false;
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && profileRef.current?.open) {
        profileRef.current.open = false;
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  const accounts = useMatch(paths.tenants + '/*');
  const contacts = useMatch(paths.tenantContacts + '/*');
  const demos = useMatch(paths.demos + '/*');
  const subscriptions = useMatch(paths.subscriptions + '/*');
  const plans = useMatch(paths.plans + '/*');
  const planFeatures = useMatch(paths.planFeatures + '/*');
  const renewals = useMatch(paths.renewals + '/*');
  const billing = useMatch(paths.billing + '/*');
  const activityLogs = useMatch(paths.activityLogs + '/*');
  const searchLabel = activityLogs
    ? 'Search tenant or activity'
    : billing
      ? 'Search business, invoice number or GSTIN'
      : renewals
        ? 'Search renewals or tenant ID'
        : planFeatures
          ? 'Search plan version or feature'
          : plans
            ? 'Search plans or pricing tiers'
            : subscriptions
              ? 'Search subscriptions, tenants or gateways'
              : demos
                ? 'Search demo bookings, tenants, reps'
                : contacts
                  ? 'Search contacts, tenant ID, or email'
                  : accounts
                    ? 'Search by tenant name or ID'
                    : 'Search by tenant name, ID, or domain';
  const sessionUser = getSessionUser();
  const displayName = sessionUser?.name || sessionUser?.email || profile.name;
  const displayInitials = sessionUser?.name
    ? getInitials(sessionUser.name)
    : sessionUser?.email
      ? getInitials(sessionUser.email.split('@')[0] ?? '')
      : accounts
        ? 'AM'
        : profile.initials;
  return (
    <header>
      <button aria-controls="sidebar" aria-label="Toggle navigation" onClick={toggle}>
        <Icon name="menu" size={18} />
      </button>
      <label className="admin-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel + '...'}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </label>
      <span className="admin-live">
        <Icon name="check" />
        All Systems Live
      </span>
      <span className="admin-bell" aria-label={profile.notifications + ' notifications'} role="img">
        <Icon name="bell" size={19} />
        <sup>{profile.notifications}</sup>
      </span>
      <details ref={profileRef} className="admin-profile">
        <summary>
          <b>{displayInitials}</b>
          <span>
            <strong>{displayName}</strong>
            {profile.role}
          </span>
          <Icon name="down" />
        </summary>
        <button
          onClick={() => {
            if (profileRef.current) profileRef.current.open = false;
            logout();
          }}
        >
          <Icon name="logout" />
          Sign out
        </button>
      </details>
    </header>
  );
}
export function AdminLayout() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [toggled, setToggled] = useState(false);
  const [search, setSearch] = useState('');
  function logout() {
    endSession();
    client.clear();
    void navigate(paths.login, { replace: true });
  }
  return (
    <div
      className={toggled ? 'shell toggled' : 'shell'}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setToggled(false);
      }}
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="admin-backdrop" aria-hidden="true" onClick={() => setToggled(false)} />
      <Sidebar
        logout={logout}
        onNavigate={() => {
          setSearch('');
          setToggled(false);
        }}
        onClose={() => setToggled(false)}
      />
      <div className="workspace">
        <Header
          toggle={() => setToggled(!toggled)}
          search={search}
          onSearch={setSearch}
          logout={logout}
        />
        <main id="content" tabIndex={-1}>
          <Outlet context={{ search, setSearch }} />
        </main>
      </div>
    </div>
  );
}
