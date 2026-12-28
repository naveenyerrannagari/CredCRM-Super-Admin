import { downloadCsv } from '../../shared/downloadCsv';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { Metrics, DashboardCharts } from './DashboardCharts';
import { TenantTable } from './TenantTable';
import { tenants, reportDate } from './dashboard.mock';
import './dashboard.css';

function exportReport() {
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
      ...tenants.map((t) => [
        t.id,
        t.name,
        t.plan,
        t.used + '/' + t.seats,
        t.extras ?? 'None',
        t.revenue,
        t.date + ' ' + t.event,
        t.health,
        t.status,
      ]),
    ],
    'tenants.csv',
  );
}
export default function DashboardPage() {
  const { search } = useOutletContext<{ search: string }>();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [showSuccess, setShowSuccess] = useState(Boolean(state?.signedIn));
  useEffect(() => {
    if (state?.signedIn) void navigate(paths.dashboard, { replace: true, state: null });
  }, [navigate, state]);
  useEffect(() => {
    if (!showSuccess) return;
    const timer = setTimeout(() => setShowSuccess(false), 4000);
    return () => clearTimeout(timer);
  }, [showSuccess]);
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
              {reportDate}
              <Icon name="down" />
            </button>
            <button onClick={() => void navigate(paths.addTenant)} className="primary">
              <Icon name="plus" />
              Add Tenant
            </button>
            <button onClick={exportReport}>
              <Icon name="download" />
              Export Report
            </button>
          </div>
        }
      />
      <Metrics />
      <DashboardCharts />
      <TenantTable search={search} />
    </div>
  );
}
