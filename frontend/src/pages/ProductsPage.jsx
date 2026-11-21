import { useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import clsx from 'clsx'
import { productsApi } from '../api/products'
import { useInventoryMutations } from '../hooks/useInventoryMutations'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { usePageTitle } from '../hooks/usePageTitle'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DialogShell } from '../components/ui/DialogShell'
import { ErrorState } from '../components/ui/ErrorState'
import { inputClasses } from '../components/ui/Field'
import { PageHeader } from '../components/layout/PageHeader'
import { ProductFormDrawer } from '../components/products/ProductFormDrawer'
import { ProductRow } from '../components/products/ProductRow'
import { ProductsEmptyState } from '../components/products/ProductsEmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'
import { getErrorMessage } from '../lib/errors'
import { SORT_OPTIONS, STOCK_FILTERS } from '../lib/product'
import { strings } from '../lib/strings'

const PER_PAGE = 12
const copy = strings.products

function FilterSelect({ label, value, onChange, className, children }) {
  const id = useId()

  return (
    <div className={clsx('relative min-w-0', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={onChange}
        className={clsx(
          inputClasses,
          'h-11 cursor-pointer appearance-none py-0 pr-10 text-base font-medium',
        )}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
        aria-hidden="true"
      />
    </div>
  )
}

function ProductsSkeleton() {
  return (
    <div aria-hidden="true">
      <ul className="space-y-2 p-2 md:hidden">
        {Array.from({ length: 5 }).map((_, index) => (
          <li
            key={index}
            className="flex items-center gap-2.5 rounded-2xl border border-line/70 bg-panel/70 px-2.5 py-1"
          >
            <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Skeleton className="h-9 w-[76px] rounded-full" />
              <Skeleton className="h-10 w-[108px] rounded-full" />
            </div>
          </li>
        ))}
      </ul>

      <ul className="hidden divide-y divide-line/80 md:block">
        {Array.from({ length: 5 }).map((_, index) => (
          <li
            key={index}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:grid-cols-[auto_minmax(0,1fr)_118px_142px_auto] sm:gap-4 sm:px-5"
          >
            <Skeleton className="h-[62px] w-[62px] rounded-2xl sm:h-14 sm:w-14" />
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-4 w-2/3 max-w-56" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-40 max-w-full sm:block" />
            </div>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="hidden h-8 w-28 rounded-full sm:block" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ProductsPage() {
  usePageTitle(copy.pageTitle)

  const [searchParams, setSearchParams] = useSearchParams()
  const listRef = useRef(null)
  const { push } = useToast()
  const { adjustStock, setAvailability, removeProduct } = useInventoryMutations()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [category, setCategory] = useState('all')
  // Dashboard stat tiles link here with ?stock=pre-applied, so the URL is
  // the single source of truth for the stock filter.
  const stockParam = searchParams.get('stock')
  const stock = STOCK_FILTERS.some((filter) => filter.value === stockParam)
    ? stockParam
    : 'all'
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [productToDelete, setProductToDelete] = useState(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const productsQuery = useQuery({
    queryKey: [
      'products',
      {
        q: debouncedSearch.trim(),
        category,
        stock,
        sort,
        page,
      },
    ],
    queryFn: () =>
      productsApi.list({
        q: debouncedSearch.trim(),
        category,
        stock,
        sort,
        page,
        per_page: PER_PAGE,
      }),
    placeholderData: keepPreviousData,
  })

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: productsApi.categories,
    staleTime: 60_000,
  })

  const items = productsQuery.data?.items ?? []
  const pagination = productsQuery.data?.pagination
  const total = pagination?.total ?? 0
  const hasFilters =
    Boolean(search.trim()) || category !== 'all' || stock !== 'all'
  const isFiltering = Boolean(debouncedSearch.trim()) || category !== 'all' || stock !== 'all'
  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (stock !== 'all' ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0)
  const stockPendingId = adjustStock.isPending ? adjustStock.variables?.id : null

  const editingId = searchParams.get('edit')
  const creating = searchParams.get('new') === '1'
  const drawerOpen = creating || Boolean(editingId)

  const resetPage = () => {
    if (page !== 1) setPage(1)
  }

  const openCreate = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    next.set('new', '1')
    setSearchParams(next)
  }

  const openEdit = (product) => {
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    next.set('edit', String(product.id))
    setSearchParams(next)
  }

  const closeDrawer = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    next.delete('edit')
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setSearch('')
    setCategory('all')
    setPage(1)
    if (searchParams.has('stock')) {
      const next = new URLSearchParams(searchParams)
      next.delete('stock')
      setSearchParams(next, { replace: true })
    }
  }

  const changeCategory = (event) => {
    setCategory(event.target.value)
    resetPage()
  }

  const changeStock = (value) => {
    resetPage()
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('stock')
    else next.set('stock', value)
    setSearchParams(next, { replace: true })
  }

  const changeSort = (event) => {
    setSort(event.target.value)
    resetPage()
  }

  const handleSearch = (event) => {
    setSearch(event.target.value)
    resetPage()
  }

  const goToPage = (nextPage) => {
    setPage(nextPage)
    window.requestAnimationFrame(() => {
      listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const handleAdjustStock = async (product, delta) => {
    try {
      const { product: updated } = await adjustStock.mutateAsync({
        id: product.id,
        delta,
      })
      push({
        title: delta < 0 ? copy.toasts.saleRecorded : copy.toasts.stockAdded,
        description: copy.toasts.stockDescription(updated.name, updated.stock),
        tone: 'success',
      })
    } catch (error) {
      push({
        title: copy.toasts.stockErrorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  const handleToggleAvailability = async (product) => {
    const nextAvailability = !product.is_available
    try {
      await setAvailability.mutateAsync({
        id: product.id,
        isAvailable: nextAvailability,
      })
      push({
        title: nextAvailability
          ? copy.toasts.availableTitle
          : copy.toasts.pausedTitle,
        description: nextAvailability
          ? copy.toasts.availableDescription(product.name)
          : copy.toasts.pausedDescription(product.name),
        tone: nextAvailability ? 'success' : 'info',
      })
    } catch (error) {
      push({
        title: copy.toasts.availabilityErrorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  const handleConfirmDelete = async () => {
    if (!productToDelete) return

    try {
      await removeProduct.mutateAsync(productToDelete.id)
      push({
        title: copy.toasts.deletedTitle,
        description: copy.toasts.deletedDescription(productToDelete.name),
        tone: 'success',
      })
      if (items.length === 1 && page > 1) setPage(page - 1)
      setProductToDelete(null)
    } catch (error) {
      push({
        title: copy.toasts.deleteErrorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  const showRangeStart = pagination && total > 0 ? (pagination.page - 1) * pagination.per_page + 1 : 0
  const showRangeEnd = pagination ? Math.min(pagination.page * pagination.per_page, total) : 0

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={copy.pageTitle}
        description={copy.description}
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {copy.add}
          </Button>
        }
      />

      <section
        aria-label={copy.searchSectionLabel}
        className="mt-2 rounded-2xl border border-line bg-panel/70 p-2 md:mt-7 md:rounded-[26px] md:p-4"
      >
        <div className="flex flex-col gap-2 md:gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="product-search" className="sr-only">
              {copy.searchLabel}
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <input
              id="product-search"
              type="search"
              value={search}
              onChange={handleSearch}
              placeholder={copy.searchPlaceholder}
              className={clsx(
                inputClasses,
                'h-11 py-0 pl-11 pr-11 text-base [&::-webkit-search-cancel-button]:hidden',
              )}
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  resetPage()
                }}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream"
                aria-label={copy.clearSearch}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-raised px-3 text-sm font-semibold text-cream transition-colors active:bg-panel"
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
            >
              <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
              {copy.filtersButton}
              {activeFilterCount > 0 ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold tabular-nums text-[#22160a]">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>

            <p className="text-sm text-faint" aria-live="polite">
              {productsQuery.isLoading
                ? copy.loading
                : copy.count(total, isFiltering)}
            </p>
          </div>

          <div className="hidden gap-3 md:flex md:items-center">
            <FilterSelect
              label={copy.filterByCategory}
              value={category}
              onChange={changeCategory}
              className="w-52"
            >
              <option value="all">{copy.allCategories}</option>
              {(categoriesQuery.data?.categories || []).map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name} ({item.count})
                </option>
              ))}
            </FilterSelect>

            <FilterSelect
              label={copy.sortProducts}
              value={sort}
              onChange={changeSort}
              className="w-48"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FilterSelect>
          </div>
        </div>

        <div className="mt-3 hidden flex-col gap-3 border-t border-line/70 pt-3 md:flex md:flex-row md:items-center md:justify-between">
          <div
            className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5"
            role="group"
            aria-label={copy.filterByStock}
          >
            {STOCK_FILTERS.map((filter) => {
              const active = stock === filter.value
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => changeStock(filter.value)}
                  aria-pressed={active}
                  className={clsx(
                    'h-8 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[11px] font-semibold transition-colors',
                    active
                      ? 'border-accent/40 bg-accent/10 text-accent'
                      : 'border-line bg-inset text-muted hover:border-line-strong hover:text-cream',
                  )}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] text-faint" aria-live="polite">
              {productsQuery.isLoading
                ? copy.loadingProducts
                : copy.count(total, isFiltering)}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-accent underline-offset-4 hover:underline"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                {copy.clearFilters}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section
        ref={listRef}
        aria-labelledby="catalog-title"
        aria-busy={productsQuery.isLoading || productsQuery.isFetching}
        className="mt-2 scroll-mt-24 md:mt-4 md:overflow-hidden md:rounded-[28px] md:border md:border-line md:bg-panel/75 md:shadow-card"
      >
        <div className="woven-strip hidden h-1 opacity-60 md:block" aria-hidden="true" />
        <h2 id="catalog-title" className="sr-only">
          {copy.catalogTitle}
        </h2>

        <div className="hidden grid-cols-[auto_minmax(0,1fr)_118px_142px_auto] items-center gap-4 border-b border-line bg-[#13100d] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint md:grid">
          <span className="w-14" aria-hidden="true" />
          <span>{copy.columns.product}</span>
          <span className="text-right">{copy.columns.price}</span>
          <span className="pl-1">{copy.columns.stock}</span>
          <span className="w-9" aria-hidden="true" />
        </div>

        {productsQuery.isLoading ? <ProductsSkeleton /> : null}

        {productsQuery.isError ? (
          <div className="p-4 sm:p-5">
            <ErrorState
              compact
              title={copy.loadErrorTitle}
              message={getErrorMessage(
                productsQuery.error,
                copy.loadErrorMessage,
              )}
              onRetry={() => productsQuery.refetch()}
            />
          </div>
        ) : null}

        {productsQuery.isSuccess && items.length === 0 ? (
          <ProductsEmptyState
            filtered={isFiltering}
            onClearFilters={clearFilters}
            onAddProduct={openCreate}
          />
        ) : null}

        {items.length > 0 ? (
          <div
            className={clsx(
              'transition-opacity duration-200',
              productsQuery.isFetching && !productsQuery.isLoading && 'opacity-70',
            )}
          >
            <ul className="space-y-2 p-2 md:space-y-0 md:divide-y md:divide-line/80 md:p-0">
              {items.map((product) => (
                <li key={product.id}>
                  <ProductRow
                    product={product}
                    onEdit={() => openEdit(product)}
                    onDelete={setProductToDelete}
                    onToggleAvailability={handleToggleAvailability}
                    onAdjustStock={handleAdjustStock}
                    stockPending={stockPendingId === product.id}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {pagination && total > 0 ? (
          <div className="mt-1 flex items-center justify-between gap-2 border-t border-line px-3 py-2 md:mt-0 md:gap-3 md:px-5 md:py-3.5">
            <p className="text-sm text-faint md:text-[11px]">
              {copy.pagination.showing}{' '}
              <span className="font-medium tabular-nums text-muted">{showRangeStart}</span>
              {'–'}
              <span className="font-medium tabular-nums text-muted">{showRangeEnd}</span>
              {' '}
              {copy.pagination.of}{' '}
              <span className="font-medium tabular-nums text-muted">{total}</span>
            </p>

            {pagination.pages > 1 ? (
              <div className="flex items-center justify-end gap-1.5 md:gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => goToPage(pagination.page - 1)}
                  disabled={!pagination.has_prev || productsQuery.isFetching}
                  aria-label={copy.pagination.previousPage}
                  className="max-md:h-10 max-md:px-3"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">{copy.pagination.previous}</span>
                </Button>
                <span className="px-1 text-sm font-medium tabular-nums text-muted md:text-[11px]">
                  {copy.pagination.pageOf(pagination.page, pagination.pages)}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => goToPage(pagination.page + 1)}
                  disabled={!pagination.has_next || productsQuery.isFetching}
                  aria-label={copy.pagination.nextPage}
                  className="max-md:h-10 max-md:px-3"
                >
                  <span className="hidden md:inline">{copy.pagination.next}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <DialogShell
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        closeOnBackdrop
        labelledBy="filters-sheet-title"
        variant="sheet"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-[26px] border-x-0 border-b-0 bg-panel md:hidden"
      >
        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-3">
            <h2 id="filters-sheet-title" className="text-lg">
              {copy.filterTitle}
            </h2>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream"
              aria-label={copy.closeFilters}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="filter-category-sheet"
                className="mb-1.5 block text-sm font-medium text-cream"
              >
                {copy.categoryLabel}
              </label>
              <div className="relative">
                <select
                  id="filter-category-sheet"
                  value={category}
                  onChange={changeCategory}
                  className={clsx(
                    inputClasses,
                    'h-12 cursor-pointer appearance-none py-0 pr-10 text-base font-medium',
                  )}
                >
                  <option value="all">{copy.allCategories}</option>
                  {(categoriesQuery.data?.categories || []).map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} ({item.count})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium text-cream">{copy.stockLabel}</p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={copy.filterByStock}>
                {STOCK_FILTERS.map((filter) => {
                  const active = stock === filter.value
                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => changeStock(filter.value)}
                      aria-pressed={active}
                      className={clsx(
                        'h-10 rounded-xl border px-2 text-sm font-semibold transition-colors',
                        active
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-line bg-inset text-muted active:bg-raised',
                      )}
                    >
                      {filter.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-sort-sheet"
                className="mb-1.5 block text-sm font-medium text-cream"
              >
                {copy.sortLabel}
              </label>
              <div className="relative">
                <select
                  id="filter-sort-sheet"
                  value={sort}
                  onChange={changeSort}
                  className={clsx(
                    inputClasses,
                    'h-12 cursor-pointer appearance-none py-0 pr-10 text-base font-medium',
                  )}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                clearFilters()
                setFiltersOpen(false)
              }}
            >
              {copy.resetFilters}
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              {copy.applyFilters}
            </Button>
          </div>
        </div>
      </DialogShell>

      {drawerOpen && creating ? (
        <ProductFormDrawer onClose={closeDrawer} />
      ) : null}
      {drawerOpen && !creating && editingId ? (
        <ProductFormDrawer productId={editingId} onClose={closeDrawer} />
      ) : null}

      <ConfirmDialog
        open={Boolean(productToDelete)}
        onClose={() => {
          if (!removeProduct.isPending) setProductToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        loading={removeProduct.isPending}
        title={copy.deleteDialog.title}
        description={
          productToDelete
            ? copy.deleteDialog.description(productToDelete.name)
            : ''
        }
        confirmLabel={copy.deleteDialog.confirm}
      />
    </div>
  )
}
