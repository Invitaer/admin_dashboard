import clsx from 'clsx';

interface BadgeProps {
  label: string;
  variant: 'success' | 'warning' | 'neutral' | 'danger' | 'info';
}

export default function Badge({ label, variant }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        {
          'bg-emerald-100 text-emerald-800': variant === 'success',
          'bg-amber-100 text-amber-800':  variant === 'warning',
          'bg-gray-100 text-gray-600': variant === 'neutral',
          'bg-red-100 text-red-700': variant === 'danger',
        },
      )}
    >
      {label}
    </span>
  );
}
