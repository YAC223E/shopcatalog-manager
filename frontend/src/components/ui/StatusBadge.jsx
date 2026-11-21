import clsx from 'clsx'
import { statusMeta } from '../../lib/product'

export function StatusBadge({ status, label, size = 'md', className }) {
  const meta = statusMeta(status)

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold leading-none',
        meta.badge,
        size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]',
        className,
      )}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {label || meta.label}
    </span>
  )
}
