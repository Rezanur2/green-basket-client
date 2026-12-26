import { useEffect, useState } from "react"
import type { OrderListMeta, OrderStatus } from "@/types/order"

interface OrderQuery {
  page: number
  status: OrderStatus | ""
}

const emptyMeta = { page: 1, limit: 10, total: 0, totalPages: 1 }

export function useOrderList<T>(
  fetchOrders: (query: OrderQuery & { limit: number }) => Promise<{
    orders: T[]
    meta: OrderListMeta
  }>
) {
  const [query, setQuery] = useState<OrderQuery>({ page: 1, status: "" })
  const [result, setResult] = useState<{
    query: OrderQuery
    orders: T[]
    meta: OrderListMeta
    error: string | null
  } | null>(null)

  useEffect(() => {
    let ignore = false

    async function loadOrders() {
      try {
        const { orders, meta } = await fetchOrders({ ...query, limit: 10 })
        if (ignore) return

        // Cancelling the last matching order can remove the current page.
        if (query.page > meta.totalPages) {
          setQuery((current) =>
            current === query ? { ...current, page: meta.totalPages } : current
          )
          return
        }
        setResult({ query, orders, meta, error: null })
      } catch (error) {
        if (ignore) return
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
      ignore = true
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
    changeStatus(status: OrderQuery["status"]) {
      if (status !== query.status || query.page !== 1) setQuery({ page: 1, status })
    },
    changePage: (page: number) => setQuery((current) => ({ ...current, page })),
    refreshOrders,
  }
}
