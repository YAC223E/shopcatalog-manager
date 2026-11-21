import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight } from 'lucide-react'
import { formatNumber, formatPrice } from '../../lib/format'
import { strings } from '../../lib/strings'

const copy = strings.dashboard.overview

const segments = [
  {
    key: 'in_stock',
    label: copy.segments.in_stock,
    color: 'bg-jade',
    dot: 'bg-jade',
    text: 'text-jade',
    href: '/products?stock=in_stock',
  },
  {
    key: 'low_stock',
    label: copy.segments.low_stock,
    color: 'bg-accent',
    dot: 'bg-accent',
    text: 'text-accent',
    href: '/products?stock=low_stock',
  },
  {
    key: 'out_of_stock',
    label: copy.segments.out_of_stock,
    color: 'bg-coral',
    dot: 'bg-coral',
    text: 'text-coral',
    href: '/products?stock=out_of_stock',
  },
]

function StatTile({ segment, value }) {
  const content = (
    <>
      <span className="flex items-center gap-1.5">
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${segment.dot}`}
          aria-hidden="true"
        />
        <span className="truncate text-[10px] font-medium text-muted">
          {segment.label}
        </span>
      </span>
      <span
        className={`mt-1 block font-display text-lg font-semibold leading-none tabular-nums ${segment.text}`}
      >
        {formatNumber(value)}
      </span>
    </>
  )

  const className =
    'block rounded-xl border border-line bg-inset px-2.5 py-2 text-left transition-colors'

  if (!segment.href) {
    return <div className={className}>{content}</div>
  }

  return (
    <Link
      to={segment.href}
      className={`${className} hover:border-line-strong hover:bg-raised active:bg-raised`}
      aria-label={copy.viewSegment(segment.label, formatNumber(value))}
    >
      {content}
    </Link>
  )
}

export function InventoryOverview({ stats }) {
  const total = stats.total_products || 0
  const out = stats.out_of_stock || 0
  const outLabel = copy.restockLabel(out)

  return (
    <section
      aria-label={copy.title}
      className="overflow-hidden rounded-[22px] border border-line bg-panel shadow-card lg:rounded-[30px]"
    >
      <div className="woven-strip h-1 opacity-90 lg:h-1.5" aria-hidden="true" />

      {/* Compact mobile / tablet overview */}
      <div className="p-4 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-cream">
            {copy.title}
          </h2>
          <span className="text-[11px] text-faint">
            {copy.productCount(total)}
          </span>
        </div>

        <div
          className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-raised"
          role="img"
          aria-label={copy.barLabel(
            stats.in_stock,
            stats.low_stock,
            stats.out_of_stock,
          )}
        >
          {segments.map((segment) =>
            stats[segment.key] > 0 ? (
              <span
                key={segment.key}
                className={`${segment.color} h-full rounded-full transition-[width] duration-500`}
                style={{ width: `${(stats[segment.key] / total) * 100}%` }}
              />
            ) : null,
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {segments.map((segment) => (
            <StatTile
              key={segment.key}
              segment={segment}
              value={stats[segment.key]}
            />
          ))}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
          <p className="whitespace-nowrap text-[11px] text-faint">
            {copy.unitsOnHand}{' '}
            <span className="font-semibold tabular-nums text-muted">
              {formatNumber(stats.total_units)}
            </span>
          </p>
          <p className="shrink-0 text-right text-[11px] text-faint">
            {copy.stockValue}{' '}
            <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-cream">
              {formatPrice(stats.inventory_value)}
            </span>
          </p>
        </div>
      </div>

      {/* Richer desktop overview */}
      <div className="hidden lg:grid lg:grid-cols-[1.12fr_0.88fr]">
        <div className="p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-cream">
              {copy.title}
            </h2>
            <span className="text-[11px] text-faint">{copy.fromCatalog}</span>
          </div>

          <div className="mt-9 flex items-end gap-4">
            <p className="font-display text-[92px] leading-[0.76] tracking-[-0.065em] text-cream">
              {formatNumber(total)}
            </p>
            <div className="pb-1">
              <p className="text-[15px] font-semibold text-cream">
                {total === 1 ? 'produit' : 'produits'}
              </p>
              <p className="mt-0.5 text-xs text-muted">{copy.inCatalog}</p>
            </div>
          </div>

          <div className="mt-9">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted">{copy.stockHealth}</p>
              <p className="text-[11px] text-faint">
                {stats.in_stock === total
                  ? copy.allHealthy
                  : copy.healthyOf(
                      formatNumber(stats.in_stock),
                      formatNumber(total),
                    )}
              </p>
            </div>

            <div
              className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-raised"
              role="img"
              aria-label={copy.barLabel(
                stats.in_stock,
                stats.low_stock,
                stats.out_of_stock,
              )}
            >
              {segments.map((segment) =>
                stats[segment.key] > 0 ? (
                  <span
                    key={segment.key}
                    className={`${segment.color} h-full rounded-full transition-[width] duration-500`}
                    style={{ width: `${(stats[segment.key] / total) * 100}%` }}
                  />
                ) : null,
              )}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2">
              {segments.map((segment) => (
                <span
                  key={segment.key}
                  className="inline-flex items-center gap-1.5 text-[11px] text-muted"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${segment.dot}`}
                    aria-hidden="true"
                  />
                  {segment.label}
                  <span className="font-semibold tabular-nums text-cream/90">
                    {formatNumber(stats[segment.key])}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-l border-t-0 border-line bg-[#13100d] p-7">
          <div className="rounded-2xl border border-coral/25 bg-coral/[0.065] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-coral">
                {copy.segments.out_of_stock}
              </p>
              <AlertTriangle className="h-4 w-4 text-coral/80" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <p className="font-display text-[46px] leading-none tracking-[-0.04em] text-coral">
                {formatNumber(out)}
              </p>
              <p className="pb-0.5 text-right text-[11px] leading-snug text-muted">
                {outLabel}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">{copy.segments.low_stock}</dt>
              <dd className="font-semibold tabular-nums text-accent">
                {formatNumber(stats.low_stock)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">{copy.unitsOnHand}</dt>
              <dd className="font-semibold tabular-nums text-cream">
                {formatNumber(stats.total_units)}
              </dd>
            </div>
            <div className="flex items-end justify-between gap-4 border-t border-line pt-3.5">
              <dt className="text-muted">{copy.stockValue}</dt>
              <dd className="text-right font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
                {formatPrice(stats.inventory_value)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

export function OverviewCaption() {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-faint">
      {copy.updatedLive}
      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
    </span>
  )
}
