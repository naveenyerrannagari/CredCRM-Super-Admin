import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Icon, type IconName } from '../../shared/components/Icon';
import type { DashboardMetric, MonthCount, PlanCount } from './dashboard.types';

const metricLinks: Record<string, string> = {
  'Total Tenants': paths.tenants,
  'Active Subscriptions': paths.subscriptions,
  'New Tenants This Week': paths.tenants,
  Demos: paths.demos,
};
const validIcons = new Set<string>(['users', 'active', 'add']);

export function Metrics({ metrics }: { metrics: DashboardMetric[] }) {
  if (!metrics.length) {
    return (
      <div className="metrics">
        <p className="panel metric">No dashboard metrics available yet.</p>
      </div>
    );
  }
  return (
    <div className="metrics">
      {metrics.map((item) => {
        const iconName =
          typeof item.icon === 'string' && validIcons.has(item.icon)
            ? (item.icon as IconName)
            : undefined;
        return (
          <Link
            className="panel metric metric-link"
            key={item.title}
            to={metricLinks[item.title] ?? paths.dashboard}
          >
            {iconName && (
              <span className="metric-icon">
                <Icon name={iconName} size={19} />
              </span>
            )}
            {item.title}
            <div>
              <strong>{item.value}</strong>
              {item.badge && <span className="pill green">{item.badge}</span>}
            </div>
            <small>
              {item.change && <b>{item.change}</b>} {item.note}
            </small>
            {iconName === 'users' && (
              <svg aria-hidden="true" width="65" height="25" viewBox="0 0 65 25">
                <path
                  d="M1 23L14 14C19 10 26 25 32 17S40 6 45 9 52 19 64 2"
                  fill="none"
                  stroke="#00b58c"
                  strokeWidth="2"
                />
              </svg>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function GrowthChart({ growth }: { growth: MonthCount[] }) {
  const [months, setMonths] = useState(6);
  const [selected, setSelected] = useState(() => Math.max(0, growth.length - 1));
  const slice = growth.slice(-months);
  if (!slice.length) {
    return (
      <article className="panel growth">
        <div className="chart-heading">
          <h2>Tenant Growth &amp; Onboarding</h2>
        </div>
        <p className="empty">No tenant growth data available yet.</p>
      </article>
    );
  }
  const safeSelected = Math.min(Math.max(selected, 0), growth.length - 1);
  const current = growth[safeSelected]!;
  const previous = safeSelected > 0 ? growth[safeSelected - 1] : undefined;
  const maxVal = Math.max(...slice.map((p) => p.count));
  const minVal = Math.min(...slice.map((p) => p.count));
  const useDefaultScale = maxVal <= 260 && minVal >= 120;
  const topVal = useDefaultScale ? 260 : Math.max(maxVal, 4);
  const bottomVal = useDefaultScale ? 120 : 0;
  const span = Math.max(topVal - bottomVal, 1);
  const scaleY = (count: number) => ((topVal - count) / span) * 140;
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round(topVal - (span * i) / 4));
  const points = slice.map(({ month, count }, index) => ({
    month,
    count,
    x: slice.length <= 1 ? 300 : (index * 600) / (slice.length - 1),
    y: scaleY(count),
    index: growth.length - slice.length + index,
  }));
  // Horizontal tangents keep the curve between adjacent monthly values.
  const line = points.reduce((path, point, index) => {
    const prev = points[index - 1];
    if (!prev) return 'M' + point.x + ' ' + point.y;
    const mid = (prev.x + point.x) / 2;
    return (
      path + ' C' + mid + ' ' + prev.y + ' ' + mid + ' ' + point.y + ' ' + point.x + ' ' + point.y
    );
  }, '');
  const active = points.find((p) => p.index === safeSelected) ?? points[points.length - 1]!;
  const change = previous ? current.count - previous.count : 0;
  return (
    <article className="panel growth">
      <div className="chart-heading">
        <h2>Tenant Growth &amp; Onboarding</h2>
        <label className="choice">
          <select
            aria-label="Growth period"
            value={months}
            onChange={(e) => {
              setMonths(Number(e.target.value));
              setSelected(Math.max(0, growth.length - 1));
            }}
          >
            <option value="6">Last 6 months</option>
            <option value="3">Last 3 months</option>
          </select>
          <Icon name="down" />
        </label>
      </div>
      <div className="plot">
        {ticks.map((value, idx) => (
          <div key={`${value}-${idx}`} className="gridline" style={{ top: idx * 25 + '%' }}>
            <span>{value}</span>
          </div>
        ))}
        <svg aria-hidden="true" viewBox="0 0 600 140" preserveAspectRatio="none">
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="#cbdcff" />
              <stop offset="1" stopColor="#f8fbff" />
            </linearGradient>
          </defs>
          {points.length > 1 && (
            <>
              <path d={line + ' V140 H' + points[0]!.x + 'Z'} fill="url(#area)" />
              <path
                d={line}
                fill="none"
                stroke="#185ada"
                strokeWidth="2.8"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        {points.map((point) => (
          <div className="month" key={point.month} style={{ left: point.x / 6 + '%' }}>
            <button
              aria-label={point.month + ': ' + point.count + ' tenants'}
              aria-pressed={point.index === active.index}
              onFocus={() => setSelected(point.index)}
              onPointerEnter={() => setSelected(point.index)}
              onClick={() => setSelected(point.index)}
              style={{ top: point.y / 1.4 + '%' }}
            >
              {point.index !== active.index && <span>{point.count}</span>}
            </button>
            <span>{point.month}</span>
          </div>
        ))}
        <div
          className="chart-tip"
          style={{
            left: active.x > 300 ? 'auto' : active.x / 6 + 4 + '%',
            right: active.x > 300 ? 104 - active.x / 6 + '%' : 'auto',
          }}
        >
          {current.month} 2026<strong>{current.count} tenants</strong>
          {previous && (
            <span>
              {change > 0 ? '+' : ''}
              {change} since {previous.month === 'Nov' ? 'November' : previous.month}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
function PlanChart({ plans }: { plans: PlanCount[] }) {
  const total = plans.reduce((sum, p) => sum + p.count, 0);
  return (
    <article className="panel plans">
      <h2>Tenants by Plan</h2>
      <div className="breakdown">
        <div className="ring">
          <svg aria-hidden="true" viewBox="0 0 100 100">
            {total === 0 ? (
              <circle cx="50" cy="50" r="43.5" fill="none" stroke="#e6edf5" strokeWidth="12.5" />
            ) : (
              plans.map((p, i) => {
                const start =
                  (plans.slice(0, i).reduce((sum, v) => sum + v.count, 0) / total) * 100;
                const dash = Math.max(0, (p.count / total) * 100 - 0.55);
                return (
                  <circle
                    key={p.name}
                    cx="50"
                    cy="50"
                    r="43.5"
                    fill="none"
                    stroke={p.color}
                    strokeWidth="12.5"
                    pathLength="100"
                    strokeDasharray={dash + ' 100'}
                    strokeDashoffset={-start}
                    transform="rotate(-90 50 50)"
                  />
                );
              })
            )}
          </svg>
          <div>
            <strong>{total}</strong>Total Tenants
          </div>
        </div>
        <div className="legend">
          {plans.length ? (
            plans.map((p) => {
              const pct = total > 0 ? Math.round((p.count / total) * 100) : 0;
              return (
                <div key={p.name}>
                  <i style={{ background: p.color }} />
                  {p.name}
                  <b>{p.count}</b>
                  <span>{pct}%</span>
                </div>
              );
            })
          ) : (
            <p className="empty">No plan distribution yet.</p>
          )}
        </div>
      </div>
    </article>
  );
}
export function DashboardCharts({ growth, plans }: { growth: MonthCount[]; plans: PlanCount[] }) {
  return (
    <div className="charts">
      <GrowthChart growth={growth} />
      <PlanChart plans={plans} />
    </div>
  );
}
