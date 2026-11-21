import clsx from 'clsx'
import { strings } from '../../lib/strings'

/**
 * The ShopCatalog mark: a woven market basket on a saffron tile.
 */
export function LogoMark({ className }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={clsx('shrink-0', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="14" fill="#F0B64A" />
      <path
        d="M15 20.5h18l-2 15.2a3 3 0 0 1-3 2.7h-8a3 3 0 0 1-3-2.7l-2-15.2Z"
        fill="#1C140C"
      />
      <path
        d="M18.5 20.5v-2.2a5.5 5.5 0 0 1 11 0v2.2"
        fill="none"
        stroke="#1C140C"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M20 26h8M20.6 31.5h6.8"
        stroke="#F0B64A"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  )
}

export function Logo({ className, markClassName, showTag = false }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={clsx('h-9 w-9', markClassName)} />
      <span className="flex min-w-0 items-center gap-2">
        <span className="font-display text-[20px] font-semibold tracking-[-0.035em] text-cream">
          ShopCatalog
        </span>
        {showTag ? (
          <span className="hidden rounded-full border border-line-strong px-2 py-0.5 text-[10px] font-medium tracking-wide text-muted sm:inline">
            {strings.app.managerTag}
          </span>
        ) : null}
      </span>
    </span>
  )
}
