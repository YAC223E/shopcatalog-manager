import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import clsx from 'clsx'
import { strings } from '../../lib/strings'

const toneStyles = {
  success: {
    icon: CheckCircle2,
    iconWrap: 'bg-jade/12 text-jade',
    border: 'border-jade/20',
  },
  error: {
    icon: TriangleAlert,
    iconWrap: 'bg-coral/12 text-coral',
    border: 'border-coral/25',
  },
  info: {
    icon: Info,
    iconWrap: 'bg-accent/12 text-accent',
    border: 'border-accent/20',
  },
}

export function ToastViewport({ toasts, dismiss }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const tone = toneStyles[toast.tone] || toneStyles.info
        const Icon = tone.icon
        return (
          <div
            key={toast.id}
            role="status"
            className={clsx(
              'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border bg-[#1a1511] p-3.5 shadow-[0_18px_50px_-18px_rgba(0,0,0,0.95)] animate-fade-up sm:w-[380px]',
              tone.border,
            )}
          >
            <span
              className={clsx(
                'grid h-8 w-8 shrink-0 place-items-center rounded-full',
                tone.iconWrap,
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold leading-snug text-cream">{toast.title}</p>
              {toast.description ? (
                <p className="mt-1 text-xs leading-relaxed text-muted">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream"
              aria-label={strings.ui.dismissNotification}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
