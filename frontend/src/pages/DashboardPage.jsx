import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus, ShoppingBasket } from 'lucide-react'
import { dashboardApi } from '../api/dashboard'
import { useAuth } from '../auth/useAuth'
import { useInventoryMutations } from '../hooks/useInventoryMutations'
import { usePageTitle } from '../hooks/usePageTitle'
import { useToast } from '../components/ui/useToast'
import { buttonClasses } from '../components/ui/buttonStyles'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { InventoryOverview } from '../components/dashboard/InventoryOverview'
import { AttentionList } from '../components/dashboard/AttentionList'
import { RecentProducts } from '../components/dashboard/RecentProducts'
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton'
import { formatLongDate, greeting } from '../lib/format'
import { getErrorMessage } from '../lib/errors'
import { strings } from '../lib/strings'

const copy = strings.dashboard

export function DashboardPage() {
  usePageTitle(copy.pageTitle)
  const { user } = useAuth()
  const { push } = useToast()
  const { adjustStock } = useInventoryMutations()

  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
  })

  const handleRestock = async (product) => {
    try {
      await adjustStock.mutateAsync({ id: product.id, delta: 1 })
      push({
        title: copy.restockSuccessTitle,
        description: copy.restockSuccessDescription(product.name),
        tone: 'success',
      })
    } catch (error) {
      push({
        title: copy.restockErrorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  const restockPendingId = adjustStock.isPending ? adjustStock.variables?.id : null
  const stats = dashboardQuery.data?.stats
  const isEmpty = stats && stats.total_products === 0

  return (
    <div>
      <header>
        <p className="text-[11px] font-medium text-muted sm:text-xs">{formatLongDate()}</p>
        <h1 className="mt-1.5 text-2xl leading-tight tracking-[-0.035em] sm:mt-2 sm:text-[48px] sm:leading-[1.02] sm:tracking-[-0.045em]">
          {greeting()}.
        </h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted sm:mt-2 sm:text-sm">
          {copy.subtitle(user?.shop_name)}
        </p>
      </header>

      {dashboardQuery.isLoading ? <DashboardSkeleton /> : null}

      {dashboardQuery.isError ? (
        <div className="mt-4 sm:mt-7">
          <ErrorState
            title={copy.loadErrorTitle}
            message={getErrorMessage(
              dashboardQuery.error,
              copy.loadErrorMessage,
            )}
            onRetry={() => dashboardQuery.refetch()}
          />
        </div>
      ) : null}

      {dashboardQuery.isSuccess && isEmpty ? (
        <section className="mt-4 overflow-hidden rounded-[26px] border border-line bg-panel shadow-card sm:mt-7 sm:rounded-[30px]">
          <div className="woven-strip h-1.5" aria-hidden="true" />
          <EmptyState
            icon={ShoppingBasket}
            title={copy.emptyTitle}
            description={copy.emptyDescription}
            action={
              <Link to="/products?new=1" className={buttonClasses()}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {copy.emptyAction}
              </Link>
            }
            className="py-16 sm:py-20"
          />
        </section>
      ) : null}

      {dashboardQuery.isSuccess && !isEmpty ? (
        <>
          <div className="mt-4 sm:mt-7">
            <InventoryOverview stats={stats} />
          </div>

          <div className="mt-3 grid items-start gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-2">
            <AttentionList
              products={dashboardQuery.data.attention_products}
              onRestock={handleRestock}
              restockPendingId={restockPendingId}
            />
            <RecentProducts products={dashboardQuery.data.recent_products} />
          </div>
        </>
      ) : null}
    </div>
  )
}
