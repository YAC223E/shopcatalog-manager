import { Link } from 'react-router-dom'
import { Check, LoaderCircle, Plus } from 'lucide-react'
import { ProductImage } from '../ui/ProductImage'
import { StatusBadge } from '../ui/StatusBadge'
import { EmptyState } from '../ui/EmptyState'
import { strings } from '../../lib/strings'

const copy = strings.dashboard.attention

function stockNote(product) {
  if (!product.is_available) return copy.paused
  if (product.stock === 0) return copy.noStock
  return copy.remaining(product.stock)
}

export function AttentionList({ products, onRestock, restockPendingId }) {
  return (
    <section
      aria-labelledby="attention-title"
      className="rounded-[22px] border border-line bg-panel/75 sm:rounded-[28px]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:gap-4 sm:px-5 sm:py-4">
        <div>
          <h2 id="attention-title" className="text-[15px] sm:text-[17px]">
            {copy.title}
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">
            {products.length === 0
              ? copy.nothing
              : copy.toCheck(products.length)}
          </p>
        </div>
        <Link
          to="/products"
          className="rounded-full px-2 py-1 text-xs font-semibold text-accent underline-offset-4 hover:underline"
        >
          {copy.viewAll}
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={Check}
          title={copy.allGoodTitle}
          description={copy.allGoodDescription}
          className="py-8 sm:py-10"
        />
      ) : (
        <ul className="divide-y divide-line/80">
          {products.map((product) => {
            const pending = restockPendingId === product.id
            return (
              <li key={product.id} className="flex items-center gap-2.5 px-3.5 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
                <Link
                  to={`/products?edit=${product.id}`}
                  className="shrink-0 overflow-hidden rounded-xl"
                  aria-label={copy.editProduct(product.name)}
                  tabIndex={-1}
                >
                  <ProductImage
                    src={product.image_url}
                    alt=""
                    category={product.category}
                    className="h-10 w-10 rounded-xl sm:h-11 sm:w-11"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products?edit=${product.id}`}
                    className="block truncate text-[13px] font-semibold text-cream transition-colors hover:text-accent"
                  >
                    {product.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={product.stock_status} size="sm" />
                    <span className="text-[10px] text-faint">{stockNote(product)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRestock(product)}
                  disabled={pending}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line-strong bg-raised text-muted transition-colors hover:border-accent/35 hover:text-accent disabled:opacity-50"
                  aria-label={copy.addOne(product.name)}
                  title={copy.addOneTitle}
                >
                  {pending ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
