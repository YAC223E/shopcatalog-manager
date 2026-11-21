import { strings } from './strings'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const PASSWORD_POLICY_HINT = strings.auth.password.hint

const CHECKS = [
  {
    key: 'length',
    label: strings.auth.password.checks.length,
    test: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    key: 'letter',
    label: strings.auth.password.checks.letter,
    test: (password) => /[A-Za-z]/.test(password),
  },
  {
    key: 'number',
    label: strings.auth.password.checks.number,
    test: (password) => /\d/.test(password),
  },
  {
    key: 'symbol',
    label: strings.auth.password.checks.symbol,
    test: (password) => /[^A-Za-z0-9\s]/.test(password),
  },
]

export function evaluatePassword(password) {
  const checks = CHECKS.map((check) => ({
    key: check.key,
    label: check.label,
    met: check.test(password),
  }))
  const score = checks.filter((check) => check.met).length
  const levels = strings.auth.password.levels
  const label =
    score <= 1
      ? levels.weak
      : score === 2
        ? levels.fair
        : score === 3
          ? levels.good
          : levels.strong

  return { checks, score, label, valid: score === CHECKS.length }
}

export function validatePassword(password) {
  const errors = strings.auth.password.errors
  if (!password) return errors.empty
  if (password.length < PASSWORD_MIN_LENGTH) return errors.tooShort
  if (password.length > PASSWORD_MAX_LENGTH) return errors.tooLong
  if (!/[A-Za-z]/.test(password)) return errors.letter
  if (!/\d/.test(password)) return errors.number
  if (!/[^A-Za-z0-9\s]/.test(password)) return errors.symbol
  return null
}
