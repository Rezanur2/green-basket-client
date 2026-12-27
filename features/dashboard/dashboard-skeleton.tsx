import { Skeleton } from "@/components/ui/skeleton"

interface DashboardSkeletonProps {
  sidebarOpen?: boolean
}

const NAV_ITEMS = [1, 2, 3, 4, 5]
const SUMMARY_CARDS = [1, 2, 3, 4]
const CONTENT_ROWS = [1, 2, 3]

export function DashboardSkeleton({
  sidebarOpen = true,
}: DashboardSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-svh flex-col bg-[#F8FAF5] text-foreground dark:bg-[#09150E]"
    >
      <span className="sr-only">Loading dashboard</span>

      <header
        aria-hidden="true"
        className="sticky top-0 z-40 border-b border-[#CBE5D4] bg-[#E0F3E6]/95 backdrop-blur-sm dark:border-[#1E3B29] dark:bg-[#0D1E14]/95"
      >
        <div className="flex h-16 items-center justify-between gap-1.5 px-2.5 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-1.5 min-[375px]:gap-2 sm:gap-2.5">
            <Skeleton className="size-9 rounded-full lg:hidden sm:size-10 motion-reduce:animate-none" />
            <Skeleton className="size-7.5 rounded-lg min-[375px]:size-8 motion-reduce:animate-none" />
            <Skeleton className="hidden h-4 w-24 rounded-md min-[360px]:block min-[375px]:h-4.5 min-[375px]:w-28 sm:h-5 motion-reduce:animate-none" />
            <Skeleton className="hidden h-5 w-20 rounded-md sm:inline-block motion-reduce:animate-none" />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Skeleton className="size-9 rounded-full sm:size-10 motion-reduce:animate-none" />
            <Skeleton className="hidden size-9 rounded-full md:inline-block md:h-10 md:w-36 motion-reduce:animate-none" />
          </div>
        </div>
      </header>

      <div aria-hidden="true" className="flex flex-1">
        <aside
          data-collapsed={!sidebarOpen}
          className="sticky top-16 hidden h-[calc(100svh-4rem)] w-64 shrink-0 flex-col overflow-hidden border-r border-[#D1E5D2] bg-[#E8F4E7] p-4 data-[collapsed=true]:w-18.5 lg:flex dark:border-[#1E3B29] dark:bg-[#112419]"
        >
          <div className="mb-3 flex items-center justify-between border-b border-[#D1E5D2] pb-3 dark:border-[#1E3B29]">
            {sidebarOpen && (
              <Skeleton className="h-6 w-32 rounded-md bg-[#D6ECD8] dark:bg-[#1A3525] motion-reduce:animate-none" />
            )}
            <Skeleton className="size-10 shrink-0 rounded-lg bg-[#D6ECD8] dark:bg-[#1A3525] motion-reduce:animate-none" />
          </div>

          <div className="flex flex-1 flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <Skeleton
                key={item}
                className="h-10 w-full rounded-lg bg-[#D6ECD8] dark:bg-[#1A3525] motion-reduce:animate-none"
              />
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#D1E5D2] pt-3 dark:border-[#1E3B29]">
            <Skeleton className="h-10 w-full rounded-lg bg-[#D6ECD8] dark:bg-[#1A3525] motion-reduce:animate-none" />
            <Skeleton className="h-10 w-full rounded-lg bg-[#D6ECD8] dark:bg-[#1A3525] motion-reduce:animate-none" />
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="space-y-2 border-b border-border pb-5">
            <Skeleton className="h-8 w-48 max-w-full rounded-md motion-reduce:animate-none" />
            <Skeleton className="h-4 w-72 max-w-full rounded-md motion-reduce:animate-none" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SUMMARY_CARDS.map((card) => (
              <div
                key={card}
                className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-24 rounded-md motion-reduce:animate-none" />
                  <Skeleton className="size-8 rounded-lg motion-reduce:animate-none" />
                </div>
                <Skeleton className="h-7 w-20 rounded-md motion-reduce:animate-none" />
                <Skeleton className="h-3 w-32 rounded-md motion-reduce:animate-none" />
              </div>
            ))}
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <Skeleton className="h-6 w-44 max-w-full rounded-md motion-reduce:animate-none" />
            <div className="space-y-3">
              {CONTENT_ROWS.map((row) => (
                <Skeleton
                  key={row}
                  className="h-12 w-full rounded-lg motion-reduce:animate-none"
                />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
