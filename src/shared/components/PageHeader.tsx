import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import './page-header.css';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface PageHeaderProps {
  title: string;
  badge?: ReactNode;
  subtitle?: ReactNode;
  backTo?: string;
  backLabel?: string;
  breadcrumbs: readonly BreadcrumbItem[];
  actions?: ReactNode;
}

export function PageHeader({
  title,
  badge,
  subtitle,
  backTo,
  backLabel = 'Go back',
  breadcrumbs,
  actions,
}: PageHeaderProps) {
  return (
    <div className="ph">
      <div className="ph-left">
        {backTo && (
          <Link className="ph-back" to={backTo} aria-label={backLabel} title={backLabel}>
            <Icon name="back" size={18} />
          </Link>
        )}
        <div className="ph-copy">
          <div className="ph-title-row">
            <h1>{title}</h1>
            {badge}
          </div>
          <nav className="ph-crumb" aria-label="Breadcrumb">
            {breadcrumbs.map((item, index) => (
              <span className="ph-crumb-item" key={item.label}>
                {index > 0 && <Icon name="right" size={12} />}
                {item.to ? (
                  <Link to={item.to}>
                    {index === 0 && <Icon name="home" size={13} />}
                    {item.label}
                  </Link>
                ) : (
                  <strong>
                    {index === 0 && <Icon name="home" size={13} />}
                    {item.label}
                  </strong>
                )}
              </span>
            ))}
            {subtitle && <span className="ph-subtitle">{subtitle}</span>}
          </nav>
        </div>
      </div>
      {actions && <div className="ph-actions">{actions}</div>}
    </div>
  );
}
