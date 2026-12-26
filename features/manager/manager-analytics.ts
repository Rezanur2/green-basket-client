import type { OrderStatus } from "@/types/order"

export interface ManagerAnalytics {
  overview: {
    total: number
    available: number
    lowStock: number
    outOfStock: number
    orders: number
    pending: number
    completed: number
    sales: number
  }
  revenue: {
    grossSalesMinor: number
    refundsMinor: number
    netSalesMinor: number
  }
  orderStatusSeries: { status: OrderStatus; count: number }[]
  salesSeries: { date: string; salesMinor: number; orders: number }[]
  inventorySeries: {
    state: "HEALTHY" | "LOW_STOCK" | "OUT_OF_STOCK"
    count: number
  }[]
}

function validAnalytics(data: ManagerAnalytics) {
  const { overview, revenue, salesSeries, inventorySeries } = data
  return (
    overview &&
    revenue &&
    [
      overview.total,
      overview.available,
      overview.lowStock,
      overview.outOfStock,
      overview.orders,
      overview.pending,
      overview.completed,
      overview.sales,
      revenue.grossSalesMinor,
      revenue.refundsMinor,
      revenue.netSalesMinor,
    ].every(Number.isSafeInteger) &&
    Array.isArray(salesSeries) &&
    salesSeries.every(
      ({ date, salesMinor }) =>
        Number.isFinite(Date.parse(date)) &&
        Number.isSafeInteger(salesMinor) &&
        salesMinor >= 0
    ) &&
    Array.isArray(inventorySeries) &&
    inventorySeries.every(
      ({ state, count }) =>
        ["HEALTHY", "LOW_STOCK", "OUT_OF_STOCK"].includes(state) &&
        Number.isSafeInteger(count) &&
        count >= 0
    )
  )
}

export async function fetchManagerAnalytics(
  signal: AbortSignal
): Promise<ManagerAnalytics> {
  const response = await fetch("/api/v1/analytics/manager", {
    credentials: "include",
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw new Error("Unable to load store analytics.")

  const body = await response.json()
  if (body?.success !== true || !body.data || !validAnalytics(body.data)) {
    throw new Error("Incomplete analytics response.")
  }
  return body.data
}
