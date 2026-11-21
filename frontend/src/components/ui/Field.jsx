import { useId } from 'react'
import { AlertCircle } from 'lucide-react'
import clsx from 'clsx'

export const inputClasses =
  'w-full rounded-2xl border border-line bg-inset px-4 py-3 text-base text-cream placeholder:text-faint transition-colors duration-200 focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:opacity-60'

function describedBy(hintId, errorId, error, hint) {
  if (error) return errorId
  if (hint) return hintId
  return undefined
}

export function FieldLabel({ htmlFor, children, required }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 flex items-center gap-1 text-sm font-medium text-cream">
      {children}
      {required ? (
        <span className="text-coral" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )
}

export function FieldMessage({ error, hint, errorId, hintId }) {
  if (error) {
    return (
      <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-xs text-coral">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{error}</span>
      </p>
    )
  }
  if (hint) {
    return (
      <p id={hintId} className="mt-1.5 text-xs text-faint">
        {hint}
      </p>
    )
  }
  return null
}

export function TextField({
  label,
  error,
  hint,
  icon: Icon,
  suffix,
  id: providedId,
  className,
  inputClassName,
  required = false,
  ...props
}) {
  const generatedId = useId()
  const id = providedId || generatedId
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  return (
    <div className={className}>
      {label ? (
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
      ) : null}
      <div className="relative">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
        ) : null}
        <input
          id={id}
          className={clsx(
            inputClasses,
            Icon && 'pl-11',
            suffix && 'pr-20',
            error && 'border-coral/55 focus:border-coral/70 focus:ring-coral/10',
            inputClassName,
          )}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(hintId, errorId, error, hint)}
          required={required}
          {...props}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold tracking-wide text-faint">
            {suffix}
          </span>
        ) : null}
      </div>
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  )
}

export function TextAreaField({
  label,
  error,
  hint,
  id: providedId,
  className,
  required = false,
  rows = 4,
  ...props
}) {
  const generatedId = useId()
  const id = providedId || generatedId
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  return (
    <div className={className}>
      {label ? (
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
      ) : null}
      <textarea
        id={id}
        rows={rows}
        className={clsx(
          inputClasses,
          'resize-y leading-relaxed',
          error && 'border-coral/55 focus:border-coral/70 focus:ring-coral/10',
        )}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(hintId, errorId, error, hint)}
        required={required}
        {...props}
      />
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  )
}
