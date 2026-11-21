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

const CATEGORY_ICONS = {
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

export function CategoryGlyph({ category, className, strokeWidth = 1.4 }) {
  const Icon = CATEGORY_ICONS[String(category || '').toLowerCase()] || Package

  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}
