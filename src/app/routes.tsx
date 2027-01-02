import { lazy, Suspense } from 'react';
import { Link, Navigate, type RouteObject, useRouteError } from 'react-router-dom';
import { isSignedIn } from '../features/auth/session';
import { AdminLayout } from '../layouts/AdminLayout';
import { Loading, Failure } from '../shared/components/Feedback';
import { paths } from './paths';
const SignInPage = lazy(() => import('../features/auth/SignInPage'));
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
const TenantAccountsPage = lazy(() => import('../features/tenants/TenantAccountsPage'));
const AddTenantPage = lazy(() => import('../features/tenants/AddTenantPage'));
const TenantProfilePage = lazy(() => import('../features/tenants/TenantProfilePage'));
const TenantContactsPage = lazy(() => import('../features/tenant-contacts/TenantContactsPage'));
const DemosPage = lazy(() => import('../features/demos/DemosPage'));
const SubscriptionsPage = lazy(() => import('../features/subscriptions/SubscriptionsPage'));
const PlansPricingPage = lazy(() => import('../features/plans/PlansPricingPage'));
const PlanFeaturesPage = lazy(() => import('../features/plan-features/PlanFeaturesPage'));
const PlanFormPage = lazy(() => import('../features/plans/PlanFormPage'));
const RenewalsPage = lazy(() => import('../features/renewals/RenewalsPage'));
const BillingInvoicesPage = lazy(() => import('../features/billing/BillingInvoicesPage'));
const ActivityLogsPage = lazy(() => import('../features/activity-logs/ActivityLogsPage'));

function GuestRoute() {
  return isSignedIn() ? (
    <Navigate to={paths.dashboard} replace />
  ) : (
    <Suspense fallback={<Loading />}>
      <SignInPage />
    </Suspense>
  );
}
function ProtectedLayout() {
  return isSignedIn() ? <AdminLayout /> : <Navigate to={paths.login} replace />;
}
function RouteError() {
  return <Failure error={useRouteError()} retry={() => window.location.reload()} />;
}
export const routes: RouteObject[] = [
  { path: paths.login, element: <GuestRoute />, errorElement: <RouteError /> },
  {
    path: paths.home,
    element: <ProtectedLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to={paths.dashboard} replace /> },
      {
        path: paths.dashboard,
        element: (
          <Suspense fallback={<Loading />}>
            <DashboardPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.tenants,
        element: (
          <Suspense fallback={<Loading />}>
            <TenantAccountsPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.addTenant,
        element: (
          <Suspense fallback={<Loading />}>
            <AddTenantPage mode="create" />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.editTenant,
        element: (
          <Suspense fallback={<Loading />}>
            <AddTenantPage mode="edit" />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.tenantProfile,
        element: (
          <Suspense fallback={<Loading />}>
            <TenantProfilePage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.tenantContacts,
        element: (
          <Suspense fallback={<Loading />}>
            <TenantContactsPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.demos,
        element: (
          <Suspense fallback={<Loading />}>
            <DemosPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.subscriptions,
        element: (
          <Suspense fallback={<Loading />}>
            <SubscriptionsPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.plans,
        element: (
          <Suspense fallback={<Loading />}>
            <PlansPricingPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.planFeatures,
        element: (
          <Suspense fallback={<Loading />}>
            <PlanFeaturesPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.newPlan,
        element: (
          <Suspense fallback={<Loading />}>
            <PlanFormPage mode="create" />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.editPlan,
        element: (
          <Suspense fallback={<Loading />}>
            <PlanFormPage mode="edit" />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.renewals,
        element: (
          <Suspense fallback={<Loading />}>
            <RenewalsPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.billing,
        element: (
          <Suspense fallback={<Loading />}>
            <BillingInvoicesPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: paths.activityLogs,
        element: (
          <Suspense fallback={<Loading />}>
            <ActivityLogsPage />
          </Suspense>
        ),
        errorElement: <RouteError />,
      },
      {
        path: '*',
        element: (
          <>
            <h1>Page not found</h1>
            <Link to={paths.home}>Return home</Link>
          </>
        ),
      },
    ],
  },
];
