import { useEffect, useState } from "react"
import type { OrderListMeta, OrderStatus } from "@/types/order"

interface OrderQuery {
  page: number
  status: OrderStatus | ""
  search: string
}

const emptyMeta = { page: 1, limit: 10, total: 0, totalPages: 1 }

export function useOrderList<T>(
  fetchOrders: (
    query: OrderQuery & { limit: number; signal?: AbortSignal }
  ) => Promise<{
    orders: T[]
    meta: OrderListMeta
  }>
) {
  const [query, setQuery] = useState<OrderQuery>({
    page: 1,
    status: "",
    search: "",
  })
  const [searchInput, setSearchInput] = useState("")
  const [result, setResult] = useState<{
    query: OrderQuery
    orders: T[]
    meta: OrderListMeta
    error: string | null
  } | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      setQuery((current) =>
        current.search === trimmed
          ? current
          : { ...current, page: 1, search: trimmed }
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()

    async function loadOrders() {
      try {
        const { orders, meta } = await fetchOrders({
          ...query,
          limit: 10,
          signal: controller.signal,
        })
        if (controller.signal.aborted) return

        // Cancelling the last matching order can remove the current page.
        if (query.page > meta.totalPages) {
          setQuery((current) =>
            current === query ? { ...current, page: meta.totalPages } : current
          )
          return
        }
        setResult({ query, orders, meta, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        setResult({
          query,
          orders: [],
          meta: emptyMeta,
          error: error instanceof Error ? error.message : "Unable to load orders.",
        })
      }
    }

    void loadOrders()
    return () => {
      controller.abort()
    }
  }, [fetchOrders, query])

  function refreshOrders() {
    // Read the latest filters even when a mutation started on another page.
    setQuery((current) => ({ ...current }))
  }

  return {
    orders: result?.orders ?? [],
    meta: result?.meta ?? emptyMeta,
    error: result?.error,
    isLoading: result?.query !== query,
    statusFilter: query.status,
    searchQuery: query.search,
    searchInput,
    setSearchInput,
    changeStatus(status: OrderQuery["status"]) {
      if (status !== query.status || query.page !== 1) {
        setQuery((current) => ({ ...current, page: 1, status }))
      }
    },
    resetFilters() {
      setSearchInput("")
      setQuery((current) =>
        current.page === 1 && current.status === "" && current.search === ""
          ? current
          : { page: 1, status: "", search: "" }
      )
    },
    changePage: (page: number) => setQuery((current) => ({ ...current, page })),
    refreshOrders,
  }
}
