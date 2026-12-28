import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../../app/paths';
import { Icon } from '../../shared/components/Icon';
import { growth, metrics, plans } from './dashboard.mock';

const metricLinks: Record<string, string> = {
  'Total Tenants': paths.tenants,
  'Active Subscriptions': paths.subscriptions,
  'New Tenants This Week': paths.tenants,
  Demos: paths.demos,
};

export function Metrics() {
  return (
    <div className="metrics">
      {metrics.map((item) => (
        <Link
          className="panel metric metric-link"
          key={item.title}
          to={metricLinks[item.title] ?? paths.dashboard}
        >
          {'icon' in item && (
            <span className="metric-icon">
              <Icon name={item.icon} size={19} />
            </span>
          )}
          {item.title}
          <div>
            <strong>{item.value}</strong>
            {'badge' in item && <span className="pill green">{item.badge}</span>}
          </div>
          <small>
            {'change' in item && <b>{item.change}</b>} {item.note}
          </small>
          {'icon' in item && item.icon === 'users' && (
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
      ))}
    </div>
  );
}

function GrowthChart() {
  const [months, setMonths] = useState(6);
  const [selected, setSelected] = useState(growth.length - 1);
  const current = growth[selected]!;
  const previous = growth[selected - 1];
  const points = growth.slice(-months).map(({ month, count }, index) => ({
    month,
    count,
    x: (index * 600) / (months - 1),
    y: 260 - count,
    index: growth.length - months + index,
  }));
  // Horizontal tangents keep the curve between adjacent monthly values.
  const line = points.reduce((path, point, index) => {
    const prev = points[index - 1];
    if (!prev) return 'M0 ' + point.y;
    const mid = (prev.x + point.x) / 2;
    return (
      path + ' C' + mid + ' ' + prev.y + ' ' + mid + ' ' + point.y + ' ' + point.x + ' ' + point.y
    );
  }, '');
  const active = points.find((p) => p.index === selected)!;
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
              setSelected(growth.length - 1);
            }}
          >
            <option value="6">Last 6 months</option>
            <option value="3">Last 3 months</option>
          </select>
          <Icon name="down" />
        </label>
      </div>
      <div className="plot">
        {[260, 225, 190, 155, 120].map((value) => (
          <div key={value} className="gridline" style={{ top: (260 - value) / 1.4 + '%' }}>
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
          <path d={line + ' V140 H0Z'} fill="url(#area)" />
          <path
            d={line}
            fill="none"
            stroke="#185ada"
            strokeWidth="2.8"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map((point) => (
          <div className="month" key={point.month} style={{ left: point.x / 6 + '%' }}>
            <button
              aria-label={point.month + ': ' + point.count + ' tenants'}
              aria-pressed={point.index === selected}
              onFocus={() => setSelected(point.index)}
              onPointerEnter={() => setSelected(point.index)}
              onClick={() => setSelected(point.index)}
              style={{ top: point.y / 1.4 + '%' }}
            >
              {point.index !== selected && <span>{point.count}</span>}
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
function PlanChart() {
  const total = plans.reduce((sum, p) => sum + p.count, 0);
  return (
    <article className="panel plans">
      <h2>Tenants by Plan</h2>
      <div className="breakdown">
        <div className="ring">
          <svg aria-hidden="true" viewBox="0 0 100 100">
            {plans.map((p, i) => {
              const start = (plans.slice(0, i).reduce((sum, v) => sum + v.count, 0) / total) * 100;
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
                  strokeDasharray={(p.count / total) * 100 - 0.55 + ' 100'}
                  strokeDashoffset={-start}
                  transform="rotate(-90 50 50)"
                />
              );
            })}
          </svg>
          <div>
            <strong>{total}</strong>Total Tenants
          </div>
        </div>
        <div className="legend">
          {plans.map((p) => (
            <div key={p.name}>
              <i style={{ background: p.color }} />
              {p.name}
              <b>{p.count}</b>
              <span>{(p.count / total) * 100}%</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
export function DashboardCharts() {
  return (
    <div className="charts">
      <GrowthChart />
      <PlanChart />
    </div>
  );
}
