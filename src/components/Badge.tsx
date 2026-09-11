import clsx from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

export default function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'badge',
        {
          'badge-default': variant === 'default',
          'badge-success': variant === 'success',
          'badge-warning': variant === 'warning',
          'badge-danger': variant === 'danger',
          'badge-info': variant === 'info',
        },
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const statusValue = status || 'active';
  const variants: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
    active: 'success',
    inactive: 'default',
    suspended: 'danger',
    pending: 'warning',
  };

  return (
    <Badge variant={variants[statusValue.toLowerCase()] || 'default'}>
      {statusValue}
    </Badge>
  );
}
