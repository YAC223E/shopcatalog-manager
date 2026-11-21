import { useId } from 'react'
import { AlertTriangle, Trash2, X } from 'lucide-react'
import { Button } from './Button'
import { DialogShell } from './DialogShell'
import { strings } from '../../lib/strings'

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = strings.common.delete,
  cancelLabel = strings.common.keepIt,
  loading = false,
  tone = 'danger',
  icon: Icon,
}) {
  const titleId = useId()
  const ToneIcon = Icon || (tone === 'danger' ? Trash2 : AlertTriangle)

  return (
    <DialogShell
      open={open}
      onClose={loading ? undefined : onClose}
      closeOnBackdrop={!loading}
      labelledBy={titleId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(92vw,430px)] overflow-y-auto rounded-[28px]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <span
            className={
              tone === 'danger'
                ? 'grid h-11 w-11 place-items-center rounded-2xl border border-coral/25 bg-coral/10 text-coral'
                : 'grid h-11 w-11 place-items-center rounded-2xl border border-accent/25 bg-accent/10 text-accent'
            }
          >
            <ToneIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="grid h-9 w-9 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream disabled:opacity-50"
            aria-label={strings.ui.closeDialog}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 id={titleId} className="mt-5 text-[22px]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
            autoFocus
            data-autofocus="true"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'dangerSolid' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </DialogShell>
  )
}
