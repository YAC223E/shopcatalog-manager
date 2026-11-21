/**
 * Product status presentation and category icon helpers.
 *
 * Status comes from the API (``stock_status``) so the low-stock threshold is
 * decided in one place on the backend.
 */

import {
  Baby,
  Flower2,
  Footprints,
  Home,
  Package,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
  Watch,
} from 'lucide-react'
import { strings } from './strings'

export const PRODUCT_STATUS = {
  in_stock: {
    label: strings.status.in_stock,
    badge: 'border-jade/25 bg-jade/10 text-jade',
    dot: 'bg-jade',
    bar: 'bg-jade',
  },
  low_stock: {
    label: strings.status.low_stock,
    badge: 'border-accent/30 bg-accent/10 text-accent',
    dot: 'bg-accent',
    bar: 'bg-accent',
  },
  out_of_stock: {
    label: strings.status.out_of_stock,
    badge: 'border-coral/30 bg-coral/10 text-coral',
    dot: 'bg-coral',
    bar: 'bg-coral',
  },
}

export const STOCK_FILTERS = [
  { value: 'all', label: strings.stockFilters.all },
  { value: 'in_stock', label: strings.stockFilters.in_stock },
  { value: 'low_stock', label: strings.stockFilters.low_stock },
  { value: 'out_of_stock', label: strings.stockFilters.out_of_stock },
]

export const SORT_OPTIONS = [
  { value: 'newest', label: strings.sortOptions.newest },
  { value: 'oldest', label: strings.sortOptions.oldest },
  { value: 'name_asc', label: strings.sortOptions.name_asc },
  { value: 'price_asc', label: strings.sortOptions.price_asc },
  { value: 'price_desc', label: strings.sortOptions.price_desc },
  { value: 'stock_asc', label: strings.sortOptions.stock_asc },
]

const CATEGORY_ICONS = {
  // Catégories du catalogue de démonstration (français).
  sacs: ShoppingBag,
  chaussures: Footprints,
  tissus: Shirt,
  électronique: Smartphone,
  electronique: Smartphone,
  beauté: Sparkles,
  beaute: Sparkles,
  'alimentation & épices': UtensilsCrossed,
  'alimentation & epices': UtensilsCrossed,
  alimentation: UtensilsCrossed,
  épices: UtensilsCrossed,
  epices: UtensilsCrossed,
  // Anciennes catégories anglaises encore présentes dans des catalogues
  // existants : les icônes continuent de fonctionner.
  bags: ShoppingBag,
  footwear: Footprints,
  fabrics: Shirt,
  clothing: Shirt,
  electronics: Smartphone,
  beauty: Sparkles,
  skincare: Sparkles,
  'food & spices': UtensilsCrossed,
  food: UtensilsCrossed,
  spices: UtensilsCrossed,
  home: Home,
  jewellery: Watch,
  jewelry: Watch,
  watches: Watch,
  baby: Baby,
  garden: Flower2,
}

export function categoryIcon(category) {
  return CATEGORY_ICONS[String(category || '').toLowerCase()] || Package
}

export function statusMeta(status) {
  return PRODUCT_STATUS[status] || PRODUCT_STATUS.out_of_stock
}
