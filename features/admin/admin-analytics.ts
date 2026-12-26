import type { OrderStatus } from "@/types/order"
import { ORDER_STATUS_LABELS } from "@/features/orders/order-formatters"

export interface AdminAnalytics {
  overview: {
    totalCustomers: number
    totalManagers: number
    totalStores: number
    totalProducts: number
    totalOrders: number
    pendingOrders: number
    deliveredOrders: number
    totalRevenueMinor: number
  }
  revenue: {
    grossRevenueMinor: number
    refundsMinor: number
    netRevenueMinor: number
  }
  orderStatusSeries: { status: OrderStatus; count: number }[]
  revenueSeries: {
    date: string
    revenueMinor: number
    refundsMinor: number
    netRevenueMinor: number
  }[]
}

function hasValidMetrics(data: AdminAnalytics) {
  const { overview, revenue, orderStatusSeries, revenueSeries } = data
  return (
    overview &&
    revenue &&
    [
      overview.totalCustomers,
      overview.totalManagers,
      overview.totalStores,
      overview.totalProducts,
      overview.totalOrders,
      overview.pendingOrders,
      overview.deliveredOrders,
      overview.totalRevenueMinor,
      revenue.grossRevenueMinor,
      revenue.refundsMinor,
      revenue.netRevenueMinor,
    ].every(Number.isSafeInteger) &&
    Array.isArray(orderStatusSeries) &&
    orderStatusSeries.every(
      ({ status, count }) =>
        Object.hasOwn(ORDER_STATUS_LABELS, status) &&
        Number.isSafeInteger(count) &&
        count >= 0
    ) &&
    Array.isArray(revenueSeries) &&
    revenueSeries.every(
      ({ date, revenueMinor, refundsMinor, netRevenueMinor }) =>
        Number.isFinite(Date.parse(date)) &&
        [revenueMinor, refundsMinor, netRevenueMinor].every(
          Number.isSafeInteger
        )
    )
  )
}

export async function fetchAdminAnalytics(
  signal: AbortSignal
): Promise<AdminAnalytics> {
  const response = await fetch("/api/v1/analytics/admin", {
    credentials: "include",
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw new Error("Unable to load platform analytics.")

  const body = await response.json()
  if (body?.success !== true || !body.data || !hasValidMetrics(body.data)) {
    throw new Error("Incomplete analytics response.")
  }
  return body.data
}
