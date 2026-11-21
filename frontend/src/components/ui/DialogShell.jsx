import { useEffect, useRef } from 'react'
import clsx from 'clsx'

/**
 * Native <dialog> wrapper.
 *
 * Using the platform dialog gives us focus trapping, Escape handling and a
 * proper top layer without shipping a focus-trap library.
 */
export function DialogShell({
  open,
  onClose,
  children,
  className,
  closeOnBackdrop = false,
  labelledBy,
  variant = 'center',
}) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return undefined

    if (open && !dialog.open) {
      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      dialog.showModal()

      // showModal() focuses the first focusable element (usually the close
      // button). Give content a way to name a more useful starting point,
      // such as the first form field.
      const focusFrame = window.requestAnimationFrame(() => {
        const target = dialog.querySelector('[data-autofocus]')
        if (target instanceof HTMLElement && dialog.open) target.focus()
      })

      return () => {
        window.cancelAnimationFrame(focusFrame)
        document.body.style.overflow = previousOverflow
        if (dialog.open) dialog.close()
      }
    }

    if (!open && dialog.open) dialog.close()
    return undefined
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={clsx(
        'm-0 border border-line bg-panel p-0 text-cream shadow-card',
        variant === 'sheet' ? 'dialog-sheet' : 'dialog-center',
        className,
      )}
      onCancel={(event) => {
        event.preventDefault()
        onClose?.()
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose?.()
      }}
    >
      {children}
    </dialog>
  )
}
