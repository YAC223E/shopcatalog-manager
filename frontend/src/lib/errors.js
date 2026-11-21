/** Helpers for turning API errors into form-friendly messages. */

import { strings } from './strings'

export function getFieldErrors(error) {
  if (!error?.details || typeof error.details !== 'object') return {}
  return error.details
}

export function getErrorMessage(error, fallback = strings.errors.generic) {
  return error?.message || fallback
}
