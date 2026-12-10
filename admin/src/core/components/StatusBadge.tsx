interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  let variantClass = 'badge-neutral';

  if (normalized === 'COMPLETED' || normalized === 'ACTIVE' || normalized === 'PAID') {
    variantClass = 'badge-success';
  } else if (normalized === 'PENDING_WITHDRAW' || normalized === 'PENDING') {
    variantClass = 'badge-warning';
  } else if (normalized === 'REJECTED' || normalized === 'INACTIVE') {
    variantClass = 'badge-error';
  }

  return <span className={`badge ${variantClass}`}>{normalized}</span>;
}
