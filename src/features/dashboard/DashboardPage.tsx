import { downloadCsv } from '../../shared/downloadCsv';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { paths } from '../../app/paths';
import { env } from '../../config/env';
import { Failure, Loading } from '../../shared/components/Feedback';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { useTenantAccounts } from '../tenants/useTenantAccounts';
import { Metrics, DashboardCharts } from './DashboardCharts';
import { TenantTable } from './TenantTable';
import { tenants as mockTenants } from './dashboard.mock';
import { useDashboard } from './useDashboard';
import './dashboard.css';

function exportReport(rows: (string | number)[][]) {
  downloadCsv(
    [
      [
        'Tenant ID',
        'Name',
        'Plan',
        'Employee Licences',
        'Add-ons',
        'Monthly Revenue',
        'Next Event',
        'Activity Health',
        'Status',
      ],
      ...rows,
    ],
    'tenants.csv',
  );
}
export default function DashboardPage() {
  const { search } = useOutletContext<{ search: string }>();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useDashboard();
  const { data: apiTenants } = useTenantAccounts({ enabled: env.VITE_DATA_SOURCE !== 'api' });
  const [showSuccess, setShowSuccess] = useState(Boolean(state?.signedIn));
  useEffect(() => {
    if (state?.signedIn) void navigate(paths.dashboard, { replace: true, state: null });
  }, [navigate, state]);
  useEffect(() => {
    if (!showSuccess) return;
    const timer = setTimeout(() => setShowSuccess(false), 4000);
    return () => clearTimeout(timer);
  }, [showSuccess]);
  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error} retry={() => void refetch()} />;
  const exportRows =
    env.VITE_DATA_SOURCE === 'api'
      ? apiTenants.map((t) => [
          t.id,
          t.name,
          t.offer.plan,
          t.used + '/' + t.seats,
          '—',
          '₹' + (t.offer.base + t.offer.tax).toFixed(2),
          t.remark,
          t.status,
          t.status,
        ])
      : mockTenants.map((t) => [
          t.id,
          t.name,
          t.plan,
          t.used + '/' + t.seats,
          t.extras ?? 'None',
          t.revenue,
          t.date + ' ' + t.event,
          t.health,
          t.status,
        ]);
  return (
    <div className="dashboard">
      {showSuccess && (
        <p className="green" role="status">
          Signed in successfully.
        </p>
      )}
      <PageHeader
        title="Tenant Dashboard"
        breadcrumbs={[{ label: 'Dashboard' }]}
        actions={
          <div className="dashboard-actions">
            <button disabled>
              <Icon name="calendar" />
              {data.reportDate || '—'}
              <Icon name="down" />
            </button>
            <button onClick={() => void navigate(paths.addTenant)} className="primary">
              <Icon name="plus" />
              Add Tenant
            </button>
            <button onClick={() => exportReport(exportRows)}>
              <Icon name="download" />
              Export Report
            </button>
          </div>
        }
      />
      <Metrics metrics={data.metrics} />
      <DashboardCharts growth={data.growth} plans={data.plans} />
      <TenantTable search={search} />
    </div>
  );
}
