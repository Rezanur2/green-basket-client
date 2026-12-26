import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import type { OrderStatus } from "@/types/order"
import { ORDER_STATUS_FILTERS } from "./order-formatters"

interface OrderFiltersProps {
  search: string
  onSearch: (value: string) => void
  placeholder: string
  mobilePlaceholder: string
  statusFilter: OrderStatus | ""
  changeStatus: (status: OrderStatus | "") => void
}

export function OrderFilters({
  search,
  onSearch,
  placeholder,
  mobilePlaceholder,
  statusFilter,
  changeStatus,
}: OrderFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
      <div className="relative min-w-0 flex-[1_1_18rem]">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          aria-label={placeholder}
          placeholder={placeholder}
          className="peer pl-9 max-sm:h-10 max-sm:placeholder:text-transparent md:text-[13px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-9 hidden -translate-y-1/2 text-sm text-muted-foreground max-sm:peer-placeholder-shown:block"
        >
          {mobilePlaceholder}
        </span>
      </div>
      <div
        className="flex min-w-0 flex-wrap gap-1.5 max-sm:w-full max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter orders by status"
      >
        {ORDER_STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.value
          return (
            <button
              key={filter.value || "ALL"}
              type="button"
              aria-pressed={active}
              onClick={() => changeStatus(filter.value)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors max-sm:h-10 max-sm:shrink-0 ${
                active
                  ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {filter.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
