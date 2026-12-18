const ORDER_STATUS_CLASSES = {
  PLACED: 'bg-primary-subtle text-primary border border-primary-subtle',
  CONFIRMED: 'bg-info-subtle text-info-emphasis border border-info-subtle',
  SHIPPED: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  DELIVERED: 'bg-success-subtle text-success border border-success-subtle',
  CANCELLED: 'bg-danger-subtle text-danger border border-danger-subtle',
};

const ROLE_CLASSES = {
  USER: 'bg-secondary-subtle text-secondary-emphasis',
  ADMIN: 'bg-primary-subtle text-primary',
  SUPER_ADMIN: 'bg-dark text-white',
};

export function OrderStatusBadge({ status }) {
  const cls = ORDER_STATUS_CLASSES[status] || 'bg-secondary-subtle text-secondary';
  return <span className={`badge rounded-pill px-3 py-2 fw-semibold ${cls}`}>{status}</span>;
}

export function RoleBadge({ role }) {
  const cls = ROLE_CLASSES[role] || 'bg-secondary-subtle text-secondary';
  return <span className={`badge rounded-pill px-2 py-1 ${cls}`}>{role}</span>;
}

export function StockBadge({ quantity }) {
  if (quantity <= 0) {
    return <span className="badge bg-danger-subtle text-danger">Out of Stock</span>;
  }
  if (quantity <= 5) {
    return <span className="badge bg-warning-subtle text-warning-emphasis">Low Stock ({quantity})</span>;
  }
  return <span className="badge bg-success-subtle text-success">In Stock ({quantity})</span>;
}
