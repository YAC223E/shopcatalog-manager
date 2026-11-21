import { useId, useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import clsx from 'clsx'
import { FieldLabel, FieldMessage, inputClasses } from './Field'
import { strings } from '../../lib/strings'

export function PasswordField({
  label = strings.auth.login.password,
  error,
  hint,
  id: providedId,
  className,
  autoComplete = 'current-password',
  ...props
}) {
  const generatedId = useId()
  const id = providedId || generatedId
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const [visible, setVisible] = useState(false)

  return (
    <div className={className}>
      <FieldLabel htmlFor={id} required={false}>
        {label}
      </FieldLabel>
      <div className="relative">
        <LockKeyhole
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          className={clsx(
            inputClasses,
            'pl-11 pr-12',
            error && 'border-coral/55 focus:border-coral/70 focus:ring-coral/10',
          )}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream"
          aria-label={
            visible ? strings.auth.password.hide : strings.auth.password.show
          }
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  )
}
