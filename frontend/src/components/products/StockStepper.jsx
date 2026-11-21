import { LoaderCircle, Minus, Plus } from 'lucide-react'
import clsx from 'clsx'
import { strings } from '../../lib/strings'

const copy = strings.products.stockStepper

export function StockStepper({
  stock,
  onDecrease,
  onIncrease,
  pending = false,
  compact = false,
  className,
}) {
  return (
    <div
      className={clsx(
        'inline-flex items-center rounded-full border border-line bg-inset p-0 md:p-0.5',
        pending && 'opacity-70',
        className,
      )}
      role="group"
      aria-label={copy.group}
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={pending || stock <= 0}
        className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-cream disabled:opacity-30 md:h-7 md:w-7"
        aria-label={copy.decrease}
        title={copy.decreaseTitle}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <span
        className={clsx(
          'inline-flex min-w-7 items-baseline justify-center gap-1 px-0.5 tabular-nums md:min-w-[2.5rem]',
          compact ? 'text-sm md:text-[12px]' : 'text-[13px]',
        )}
        aria-live="polite"
      >
        {pending ? (
          <LoaderCircle
            className="h-3.5 w-3.5 animate-spin text-accent"
            aria-label={copy.updating}
          />
        ) : (
          <>
            <span className="font-bold text-cream">{stock}</span>
            <span className="hidden text-[9px] font-medium text-faint md:inline">
              {copy.remaining}
            </span>
          </>
        )}
      </span>

      <button
        type="button"
        onClick={onIncrease}
        disabled={pending}
        className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-jade disabled:opacity-30 md:h-7 md:w-7"
        aria-label={copy.increase}
        title={copy.increaseTitle}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
