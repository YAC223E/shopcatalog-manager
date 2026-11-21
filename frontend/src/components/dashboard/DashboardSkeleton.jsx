import { Skeleton } from '../ui/Skeleton'
import { strings } from '../../lib/strings'

export function DashboardSkeleton() {
  return (
    <div className="mt-4 space-y-3 sm:mt-7 sm:space-y-4" aria-busy="true">
      <span className="sr-only">{strings.dashboard.loadingLabel}</span>
      <div className="overflow-hidden rounded-[22px] border border-line bg-panel sm:rounded-[30px]">
        <div className="woven-strip h-1 opacity-40 lg:h-1.5" aria-hidden="true" />
        <div className="p-4 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="mt-3 h-2 w-full rounded-full" />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
          <Skeleton className="mt-3 h-4 w-full" />
        </div>
        <div className="hidden lg:grid lg:grid-cols-[1.12fr_0.88fr]">
          <div className="space-y-6 p-8">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-20 w-44" />
            <div className="space-y-3">
              <Skeleton className="h-3 w-full max-w-sm" />
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
          </div>
          <div className="space-y-4 border-l border-line bg-[#13100d] p-7">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <Skeleton className="h-60 rounded-[22px] sm:h-72 sm:rounded-[28px]" />
        <Skeleton className="h-60 rounded-[22px] sm:h-72 sm:rounded-[28px]" />
      </div>
    </div>
  )
}
