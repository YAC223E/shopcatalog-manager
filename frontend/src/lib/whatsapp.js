/**
 * Build the message a shop owner pastes into WhatsApp.
 *
 * Kept separate from the UI so the exact customer-facing format can be
 * reviewed and reused by future share actions.
 */

import { CURRENCY } from './format'

const priceFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
})

function formatWhatsAppPrice(value) {
  const amount = Number(value)
  const formatted = priceFormatter.format(
    Number.isFinite(amount) ? amount : 0,
  )
  // French formatting uses narrow no-break spaces for thousands. Normal
  // spaces are safer when the text is pasted into other apps.
  return `${formatted.replace(/[\u00a0\u202f]/g, ' ')} ${CURRENCY}`
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function buildWhatsAppMessage(product) {
  const name = clean(product?.name) || 'Produit'
  const stock = Math.max(0, Math.trunc(Number(product?.stock) || 0))
  const isOutOfStock =
    product?.stock_status === 'out_of_stock' ||
    product?.is_available === false ||
    stock <= 0

  const stockLine = isOutOfStock
    ? '*Rupture de stock*'
    : `*En stock* (${stock} restants)`
  const category = clean(product?.category) || 'Autre'
  const description = clean(product?.description)

  const lines = [
    `*${name}*`,
    '',
    `💰 Prix : *${formatWhatsAppPrice(product?.price)}*`,
    `📦 Stock : ${stockLine}`,
    '',
    `Catégorie : ${category}`,
  ]

  if (description) {
    lines.push('', description)
  }

  return lines.join('\n')
}
