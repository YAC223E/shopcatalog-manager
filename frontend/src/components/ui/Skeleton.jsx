import clsx from 'clsx'

export function Skeleton({ className }) {
  return (
    <div
      className={clsx('animate-pulse rounded-xl bg-raised', className)}
      aria-hidden="true"
    />
  )
}
