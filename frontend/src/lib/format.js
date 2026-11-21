/**
 * Small formatting helpers shared across the app.
 *
 * Currency is intentionally configurable: shops in different countries can
 * change VITE_CURRENCY without touching application code. French is the only
 * interface language, so the default locale is fr-FR and numbers use French
 * grouping (8 648 000 FCFA).
 */

import { strings } from './strings'

const CURRENCY = (import.meta.env.VITE_CURRENCY || 'FCFA').trim()
const LOCALE = (import.meta.env.VITE_LOCALE || 'fr-FR').trim()

const numberFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const relativeFormatter = new Intl.RelativeTimeFormat(LOCALE, {
  numeric: 'auto',
})

// Intl uses narrow no-break spaces for French grouping. A regular space keeps
// the display identical to the shop's price tags and to WhatsApp messages.
function plainSpaces(value) {
  return value.replace(/[\u00a0\u202f]/g, ' ')
}

export function formatPrice(value) {
  return `${formatNumber(value)} ${CURRENCY}`
}

export function formatNumber(value) {
  const amount = Number(value)
  return plainSpaces(
    numberFormatter.format(Number.isFinite(amount) ? amount : 0),
  )
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFormatter.format(date)
}

export function formatLongDate(value = new Date()) {
  return longDateFormatter.format(value)
}

export function timeAgo(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const absolute = Math.abs(seconds)

  if (absolute < 60) return strings.common.justNow
  if (absolute < 3600) {
    return relativeFormatter.format(Math.round(seconds / 60), 'minute')
  }
  if (absolute < 86_400) {
    return relativeFormatter.format(Math.round(seconds / 3600), 'hour')
  }
  if (absolute < 604_800) {
    return relativeFormatter.format(Math.round(seconds / 86_400), 'day')
  }
  return formatDate(value)
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return strings.dashboard.greetings.morning
  if (hour < 17) return strings.dashboard.greetings.afternoon
  return strings.dashboard.greetings.evening
}

export function initials(name = '') {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) return 'SC'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export { CURRENCY }
