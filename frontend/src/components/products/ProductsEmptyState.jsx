import { SearchX, ShoppingBasket } from 'lucide-react'
import { EmptyState } from '../ui/EmptyState'
import { Button } from '../ui/Button'
import { strings } from '../../lib/strings'

const copy = strings.products.empty

export function ProductsEmptyState({ filtered, onClearFilters, onAddProduct }) {
  if (filtered) {
    return (
      <EmptyState
        icon={SearchX}
        title={copy.filteredTitle}
        description={copy.filteredDescription}
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            {strings.products.clearSearchAndFilters}
          </Button>
        }
      />
    )
  }

  return (
    <EmptyState
      icon={ShoppingBasket}
      title={copy.emptyTitle}
      description={copy.emptyDescription}
      action={
        <Button onClick={onAddProduct}>
          {copy.addFirst}
        </Button>
      }
    />
  )
}
