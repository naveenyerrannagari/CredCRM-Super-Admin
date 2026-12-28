export const paths = {
  home: '/',
  login: '/login',
  dashboard: '/dashboard',
  tenants: '/tenants',
  addTenant: '/tenants/new',
  editTenant: '/tenants/:tenantId/edit',
  tenantProfile: '/tenants/:tenantId',
  demos: '/demos',
  subscriptions: '/subscriptions',
  plans: '/plans',
  newPlan: '/plans/new',
  editPlan: '/plans/:planId/edit',
  renewals: '/renewals',
  billing: '/billing',
  activityLogs: '/activity-logs',
} as const;

export function tenantProfilePath(tenantId: string) {
  return `/tenants/${encodeURIComponent(tenantId)}`;
}

export function editTenantPath(tenantId: string) {
  return `/tenants/${encodeURIComponent(tenantId)}/edit`;
}

export function editPlanPath(planId: string) {
  return `/plans/${encodeURIComponent(planId)}/edit`;
}
