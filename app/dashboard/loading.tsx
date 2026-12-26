import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh flex-col bg-background text-foreground"
    >
      <span className="sr-only">Loading dashboard</span>
      <div className="flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="flex flex-1">
        <div className="hidden w-64 shrink-0 border-r border-border bg-card/50 p-4 lg:block">
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <Skeleton key={item} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        </div>
        <div className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <Skeleton className="h-9 w-56" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <Skeleton key={card} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}
