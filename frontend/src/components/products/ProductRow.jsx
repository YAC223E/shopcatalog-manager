import { Pencil, PackageCheck, PackageX, Trash2 } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { ProductImage } from '../ui/ProductImage'
import { ActionMenu } from '../ui/ActionMenu'
import { StockStepper } from './StockStepper'
import { WhatsAppCopyButton } from './WhatsAppCopyButton'
import { formatPrice } from '../../lib/format'
import { strings } from '../../lib/strings'

const copy = strings.products

export function ProductRow({
  product,
  onEdit,
  onDelete,
  onToggleAvailability,
  onAdjustStock,
  stockPending = false,
}) {
  const isOut = product.stock_status === 'out_of_stock'

  const menuItems = [
    {
      label: copy.menu.edit,
      icon: Pencil,
      onClick: onEdit,
    },
    {
      label: product.is_available
        ? copy.menu.markUnavailable
        : copy.menu.markAvailable,
      icon: product.is_available ? PackageX : PackageCheck,
      onClick: () => onToggleAvailability(product),
    },
    {
      label: copy.menu.delete,
      icon: Trash2,
      danger: true,
      onClick: () => onDelete(product),
    },
  ]

  return (
    <>
      {/* Compact phone row */}
      <article className="group flex items-center gap-2.5 rounded-2xl border border-line/70 bg-panel/70 px-2.5 py-1 transition-colors active:bg-raised/30 md:hidden">
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 overflow-hidden rounded-xl"
          aria-label={copy.row.edit(product.name)}
          tabIndex={-1}
        >
          <ProductImage
            src={product.image_url}
            alt=""
            category={product.category}
            className={
              isOut
                ? 'h-14 w-14 rounded-xl opacity-60 saturate-50'
                : 'h-14 w-14 rounded-xl'
            }
          />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onEdit}
            className="block max-w-full truncate text-left text-sm font-semibold text-cream transition-colors active:text-accent"
          >
            {product.name}
          </button>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-cream">
            {formatPrice(product.price)}
          </p>
          <StatusBadge status={product.stock_status} size="sm" className="mt-1" />
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <div className="flex items-center gap-1">
            <WhatsAppCopyButton product={product} />
            <ActionMenu label={product.name} items={menuItems} />
          </div>
          <StockStepper
            stock={product.stock}
            pending={stockPending}
            compact
            onDecrease={() => onAdjustStock(product, -1)}
            onIncrease={() => onAdjustStock(product, 1)}
          />
        </div>
      </article>

      {/* Existing tablet / desktop row */}
      <article className="group hidden grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-4 py-4 transition-colors hover:bg-raised/25 sm:grid-cols-[auto_minmax(0,1fr)_118px_142px_auto] sm:items-center sm:gap-4 sm:px-5 md:grid">
        <button
          type="button"
          onClick={onEdit}
          className="overflow-hidden rounded-2xl"
          aria-label={copy.row.edit(product.name)}
          tabIndex={-1}
        >
          <ProductImage
            src={product.image_url}
            alt=""
            category={product.category}
            className={
              isOut
                ? 'h-[62px] w-[62px] rounded-2xl opacity-60 saturate-50 sm:h-14 sm:w-14'
                : 'h-[62px] w-[62px] rounded-2xl sm:h-14 sm:w-14'
            }
          />
        </button>

        <div className="min-w-0">
          <button
            type="button"
            onClick={onEdit}
            className="block max-w-full truncate text-left text-[15px] font-semibold text-cream transition-colors hover:text-accent"
          >
            {product.name}
          </button>

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">{product.category}</span>
            <StatusBadge status={product.stock_status} size="sm" />
          </div>

          <p className="mt-1.5 hidden line-clamp-1 text-xs text-faint sm:block">
            {product.description || copy.row.noDescription}
          </p>

          <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
            <span className="text-sm font-semibold tabular-nums text-cream">
              {formatPrice(product.price)}
            </span>
            <StockStepper
              stock={product.stock}
              pending={stockPending}
              compact
              onDecrease={() => onAdjustStock(product, -1)}
              onIncrease={() => onAdjustStock(product, 1)}
            />
          </div>

          <WhatsAppCopyButton product={product} className="mt-2.5 sm:mt-2" />
        </div>

        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold tabular-nums text-cream">
            {formatPrice(product.price)}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">{copy.row.sellingPrice}</p>
        </div>

        <div className="hidden flex-col gap-1.5 sm:flex">
          <StockStepper
            stock={product.stock}
            pending={stockPending}
            onDecrease={() => onAdjustStock(product, -1)}
            onIncrease={() => onAdjustStock(product, 1)}
          />
          <p className="pl-1 text-[10px] text-faint">
            {product.stock === 0 ? copy.row.addStockToSell : copy.row.tapAfterSale}
          </p>
        </div>

        <ActionMenu label={product.name} items={menuItems} />
      </article>
    </>
  )
}
