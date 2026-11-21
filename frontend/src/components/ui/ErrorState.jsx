import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from './Button'
import { strings } from '../../lib/strings'

export function ErrorState({
  title = strings.errors.loadTitle,
  message = strings.errors.loadMessage,
  onRetry,
  compact = false,
}) {
  return (
    <div
      className={
        compact
          ? 'flex items-start gap-3 rounded-2xl border border-coral/20 bg-coral/[0.06] p-4'
          : 'flex flex-col items-center justify-center rounded-3xl border border-line bg-panel px-6 py-14 text-center'
      }
    >
      <div
        className={
          compact
            ? 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-coral/10 text-coral'
            : 'grid h-14 w-14 place-items-center rounded-2xl border border-coral/20 bg-coral/10 text-coral'
        }
      >
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className={compact ? 'min-w-0 flex-1' : 'mt-4'}>
        <h3 className={compact ? 'text-sm font-semibold text-cream' : 'text-xl'}>{title}</h3>
        <p className="mt-1 text-sm text-muted">{message}</p>
        {onRetry ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            className={compact ? 'mt-3' : 'mt-5'}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.errors.retry}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
