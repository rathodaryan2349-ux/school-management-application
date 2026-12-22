import React from 'react';

export function StatCard({ title, value, subtitle, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-primary bg-opacity-10 text-primary',
    success: 'bg-success bg-opacity-10 text-success',
    warning: 'bg-warning bg-opacity-10 text-warning',
    danger: 'bg-danger bg-opacity-10 text-danger',
    navy: 'bg-navy text-gold',
  };
  return (
    <div className="card-enterprise p-3 p-md-4 h-100">
      <div className="d-flex justify-content-between align-items-start gap-3">
        <div>
          <div className="text-secondary small fw-semibold text-uppercase">{title}</div>
          <div className="fs-3 fw-bold mt-1 text-navy">{value ?? '—'}</div>
          {subtitle && <div className="small text-secondary mt-1">{subtitle}</div>}
        </div>
        {icon && (
          <div
            className={`rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 ${toneClasses[tone] || toneClasses.primary}`}
            style={{ width: 46, height: 46 }}
          >
            <i className={`bi ${icon} fs-5`} aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
      <div>
        <h1 className="h3 fw-bold mb-1">{title}</h1>
        {subtitle && <p className="text-secondary mb-0 small">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="card-enterprise p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mb-3">
          <div className="skeleton-line mb-2" style={{ width: `${75 - (i % 3) * 15}%` }} />
          <div className="skeleton-line" style={{ width: '92%', height: 10 }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'bi-inbox', title = 'No records yet', description, action }) {
  return (
    <div className="card-enterprise p-5 text-center">
      <div className="mx-auto mb-3 rounded-circle surface-soft border d-flex align-items-center justify-content-center" style={{ width: 64, height: 64 }}>
        <i className={`bi ${icon} fs-3 text-secondary`} aria-hidden="true" />
      </div>
      <h2 className="h5 fw-bold mb-1">{title}</h2>
      {description && <p className="text-secondary small mb-3 mx-auto" style={{ maxWidth: 420 }}>{description}</p>}
      {action}
    </div>
  );
}

export function StatusAlert({ error, success, onDismiss }) {
  if (!error && !success) return null;
  return (
    <div className={`alert ${error ? 'alert-danger' : 'alert-success'} alert-dismissible fade show d-flex align-items-center gap-2`} role="alert">
      <i className={`bi ${error ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill'}`} />
      <div className="flex-grow-1 small fw-medium">{error || success}</div>
      {onDismiss && <button type="button" className="btn-close" aria-label="Close" onClick={onDismiss} />}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    ACTIVE: 'success',
    PUBLISHED: 'success',
    PAID: 'success',
    SUCCESS: 'success',
    APPROVED: 'success',
    PRESENT: 'success',
    CHECKED: 'success',
    RETURNED: 'success',
    PARTIAL: 'warning',
    PENDING: 'warning',
    SUBMITTED: 'warning',
    WAITLISTED: 'warning',
    LATE: 'warning',
    ISSUED: 'primary',
    CHECKED_IN: 'primary',
    UNPAID: 'danger',
    REJECTED: 'danger',
    ABSENT: 'danger',
    WITHDRAWN: 'secondary',
    ARCHIVED: 'secondary',
    DRAFT: 'secondary',
  };
  const variant = map[status] || 'secondary';
  return <span className={`badge text-bg-${variant}`}>{status}</span>;
}
