import { dataSource } from '../../shared/api/dataSource';
import { buildDefaultTenantProfile, tenantProfiles } from './tenantProfile.mock';
import type { TenantProfile } from './tenantProfile.types';
import type { Account } from './tenants.mock';

// Supply the remote Spring Boot adapter once GET /tenants/{tenantId}/profile is agreed.
export function loadTenantProfile(account: Account, signal: AbortSignal) {
  return dataSource<TenantProfile>(async (abortSignal) => {
    abortSignal.throwIfAborted();
    return tenantProfiles[account.id] ?? buildDefaultTenantProfile(account);
  })(signal);
}
