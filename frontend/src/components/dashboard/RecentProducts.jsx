import { Link } from 'react-router-dom'
import { ProductImage } from '../ui/ProductImage'
import { StatusBadge } from '../ui/StatusBadge'
import { formatPrice, timeAgo } from '../../lib/format'
import { strings } from '../../lib/strings'

const copy = strings.dashboard.recent

export function RecentProducts({ products }) {
  return (
    <section
      aria-labelledby="recent-title"
      className="rounded-[22px] border border-line bg-panel/75 sm:rounded-[28px]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:gap-4 sm:px-5 sm:py-4">
        <div>
          <h2 id="recent-title" className="text-[15px] sm:text-[17px]">
            {copy.title}
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">{copy.subtitle}</p>
        </div>
        <Link
          to="/products"
          className="rounded-full px-2 py-1 text-xs font-semibold text-accent underline-offset-4 hover:underline"
        >
          {copy.viewAll}
        </Link>
      </div>

      <ul className="divide-y divide-line/80">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              to={`/products?edit=${product.id}`}
              className="flex items-center gap-2.5 px-3.5 py-3 transition-colors hover:bg-raised/25 sm:gap-3 sm:px-5 sm:py-3.5"
            >
              <ProductImage
                src={product.image_url}
                alt=""
                category={product.category}
                className="h-10 w-10 rounded-xl sm:h-11 sm:w-11"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-cream">{product.name}</p>
                <p className="mt-0.5 text-[10px] text-faint">
                  {copy.added(timeAgo(product.created_at))}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <p className="text-[12px] font-semibold tabular-nums text-cream/90">
                  {formatPrice(product.price)}
                </p>
                <StatusBadge status={product.stock_status} size="sm" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
