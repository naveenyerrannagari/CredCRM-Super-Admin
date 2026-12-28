import { useState } from 'react';
import type { TenantProfile } from './tenantProfile.types';

const tabs = [
  { id: 'analytics', label: 'Analytics' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'payments', label: 'Payments' },
  { id: 'activity', label: 'Activity Logs' },
  { id: 'wallet', label: 'Wallet Transactions' },
  { id: 'banks', label: 'Bank-wise Performance' },
] as const;

type TabId = (typeof tabs)[number]['id'];

const formatInr = (value: number, decimals = 2) =>
  '₹' +
  value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export function TenantProfileTabs({ profile }: { profile: TenantProfile }) {
  const [active, setActive] = useState<TabId>('analytics');
  const maxApps = Math.max(1, ...profile.analytics.monthlyApplications.map((m) => m.count));

  return (
    <section className="tp-card tp-tabs-card" aria-label="Tenant records">
      <div className="tp-tablist" role="tablist" aria-label="Tenant profile sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tp-tab-${tab.id}`}
            aria-controls={`tp-panel-${tab.id}`}
            aria-selected={active === tab.id}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`tp-panel-${active}`}
        aria-labelledby={`tp-tab-${active}`}
        className="tp-tabpanel"
      >
        {active === 'analytics' && (
          <div className="tp-analytics">
            <div className="tp-kpis">
              <div>
                <span>Active users</span>
                <strong>{profile.analytics.activeUsers}</strong>
              </div>
              <div>
                <span>Total applications</span>
                <strong>{profile.analytics.totalApplications}</strong>
              </div>
              <div>
                <span>Disbursed amount</span>
                <strong>{formatInr(profile.analytics.disbursedAmount, 0)}</strong>
              </div>
              <div>
                <span>Conversion rate</span>
                <strong>{profile.analytics.conversionRate}%</strong>
              </div>
            </div>
            <div className="tp-bars" aria-label="Monthly applications trend">
              {profile.analytics.monthlyApplications.map((item) => (
                <div className="tp-bar-col" key={item.month}>
                  <span className="tp-bar-value">{item.count}</span>
                  <div className="tp-bar-track">
                    <div
                      className="tp-bar-fill"
                      style={{ height: `${Math.round((item.count / maxApps) * 100)}%` }}
                    />
                  </div>
                  <span className="tp-bar-label">{item.month}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {active === 'subscriptions' && (
          <div className="tp-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Plan</th>
                  <th>Cycle</th>
                  <th>Period</th>
                  <th>Amount (incl. GST)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {profile.subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td>{sub.id}</td>
                    <td>{sub.plan}</td>
                    <td>{sub.cycle}</td>
                    <td>{sub.period}</td>
                    <td>{formatInr(sub.amount)}</td>
                    <td>
                      <span className={`tp-pill ${sub.status.toLowerCase()}`}>{sub.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {active === 'payments' &&
          (profile.payments.length ? (
            <div className="tp-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.payments.map((pay) => (
                    <tr key={pay.id}>
                      <td>{pay.id}</td>
                      <td>{pay.date}</td>
                      <td>{pay.description}</td>
                      <td>{pay.method}</td>
                      <td>{formatInr(pay.amount)}</td>
                      <td>
                        <span className={`tp-pill ${pay.status.toLowerCase()}`}>{pay.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="tp-empty">No payments recorded for this tenant yet.</p>
          ))}

        {active === 'activity' && (
          <ul className="tp-logs">
            {profile.activityLogs.map((entry) => (
              <li key={entry.id}>
                <div>
                  <strong>{entry.action}</strong>
                  <span>{entry.detail}</span>
                </div>
                <small>
                  {entry.actor} · {entry.timestamp}
                </small>
              </li>
            ))}
          </ul>
        )}

        {active === 'wallet' &&
          (profile.walletTransactions.length ? (
            <div className="tp-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Balance after</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.walletTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>{tx.id}</td>
                      <td>{tx.date}</td>
                      <td>
                        <span
                          className={`tp-pill ${tx.type === 'Recharge' ? 'active' : 'pending'}`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td>{tx.description}</td>
                      <td className={tx.type === 'Recharge' ? 'tp-positive' : 'tp-negative'}>
                        {tx.type === 'Recharge' ? '+' : '-'}
                        {formatInr(tx.amount)}
                      </td>
                      <td>{formatInr(tx.balanceAfter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="tp-empty">
              No wallet transactions yet. Use Wallet adjustment above to record one.
            </p>
          ))}

        {active === 'banks' &&
          (profile.bankPerformance.length ? (
            <div className="tp-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bank</th>
                    <th>Applications</th>
                    <th>Approved</th>
                    <th>Disbursed</th>
                    <th>Approval rate</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.bankPerformance.map((row) => (
                    <tr key={row.bank}>
                      <td>
                        <strong>{row.bank}</strong>
                      </td>
                      <td>{row.applications}</td>
                      <td>{row.approved}</td>
                      <td>{formatInr(row.disbursed, 0)}</td>
                      <td>{row.approvalRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="tp-empty">No bank-wise performance data recorded yet.</p>
          ))}
      </div>
    </section>
  );
}
