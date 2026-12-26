import type { CustomerOrderListItem, OrderStatus } from "@/types/order"
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/features/orders/order-formatters"

export interface CustomerAnalytics {
  overview: {
    totalOrders: number
    pendingOrders: number
    completedOrders: number
    cancelledOrders: number
  }
  recentOrders: Pick<
    CustomerOrderListItem,
    | "id"
    | "orderNumber"
    | "checkoutId"
    | "storeId"
    | "storeName"
    | "totalMinor"
    | "currency"
    | "paymentMethod"
    | "paymentStatus"
    | "orderStatus"
    | "itemCount"
    | "createdAt"
  >[]
  statusSeries: { status: OrderStatus; count: number }[]
}

function isCount(value: number) {
  return Number.isSafeInteger(value) && value >= 0
}

function validAnalytics({
  overview,
  recentOrders,
  statusSeries,
}: CustomerAnalytics) {
  return (
    overview &&
    [
      overview.totalOrders,
      overview.pendingOrders,
      overview.completedOrders,
      overview.cancelledOrders,
    ].every(isCount) &&
    Array.isArray(statusSeries) &&
    statusSeries.every(
      ({ status, count }) =>
        Object.hasOwn(ORDER_STATUS_LABELS, status) && isCount(count)
    ) &&
    Array.isArray(recentOrders) &&
    recentOrders.every(
      (order) =>
        typeof order.id === "string" &&
        typeof order.orderNumber === "string" &&
        typeof order.storeName === "string" &&
        Number.isFinite(Date.parse(order.createdAt)) &&
        order.currency === "BDT" &&
        isCount(order.totalMinor) &&
        Object.hasOwn(PAYMENT_STATUS_LABELS, order.paymentStatus) &&
        Object.hasOwn(ORDER_STATUS_LABELS, order.orderStatus)
    )
  )
}

export async function fetchCustomerAnalytics(
  signal: AbortSignal
): Promise<CustomerAnalytics> {
  const response = await fetch("/api/v1/analytics/customer", {
    credentials: "include",
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw new Error("Unable to load customer analytics.")
  const body = await response.json()
  if (body?.success !== true || !body.data || !validAnalytics(body.data)) {
    throw new Error("Incomplete analytics response.")
  }
  return body.data
}
