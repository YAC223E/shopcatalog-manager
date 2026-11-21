import clsx from 'clsx'
import { Check, Minus } from 'lucide-react'
import { evaluatePassword } from '../../lib/passwordPolicy'
import { strings } from '../../lib/strings'

const levels = strings.auth.password.levels

const TONES = {
  [levels.weak]: { bar: 'bg-coral', text: 'text-coral' },
  [levels.fair]: { bar: 'bg-clay', text: 'text-clay' },
  [levels.good]: { bar: 'bg-accent', text: 'text-accent' },
  [levels.strong]: { bar: 'bg-jade', text: 'text-jade' },
}

export function PasswordStrengthMeter({ password }) {
  if (!password) return null

  const { checks, score, label } = evaluatePassword(password)
  const tone = TONES[label]

  return (
    <div className="mt-2.5">
      <div className="flex gap-1.5" aria-hidden="true">
        {checks.map((check, index) => (
          <span
            key={check.key}
            className={clsx(
              'h-1 flex-1 rounded-full transition-colors duration-200',
              index < score ? tone.bar : 'bg-line',
            )}
          />
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-xs">
        <span className="text-faint">{strings.auth.password.strength}</span>
        <span className={clsx('font-semibold', tone.text)} aria-live="polite">
          {label}
        </span>
      </div>

      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {checks.map((check) => (
          <li
            key={check.key}
            className={clsx(
              'flex items-center gap-1.5',
              check.met ? 'text-jade' : 'text-faint',
            )}
          >
            {check.met ? (
              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{check.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
