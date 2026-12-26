import type { OrderPaymentStatus, OrderStatus } from "@/types/order"

const bdtFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatBdtMinor(amountMinor: number) {
  return bdtFormatter.format(amountMinor / 100)
}

export function formatOrderDate(dateValue: string) {
  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return "—"
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export const ORDER_STATUS_STEPS: { value: OrderStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "READY_FOR_DELIVERY", label: "Ready for Delivery" },
  { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
]

export const ORDER_STATUS_FILTERS: {
  value: "" | OrderStatus
  label: string
}[] = [
  { value: "", label: "All" },
  ...ORDER_STATUS_STEPS,
  { value: "CANCELLED", label: "Cancelled" },
]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  READY_FOR_DELIVERY: "Ready for Delivery",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
}

export const PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUND_PENDING: "Refund Pending",
  REFUNDED: "Refunded",
  REFUND_FAILED: "Refund Failed",
}

export const NEXT_ORDER_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PROCESSING",
  PROCESSING: "READY_FOR_DELIVERY",
  READY_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
}

export function getOrderStatusBadgeClass(status: OrderStatus, layout?: "card") {
  if (layout === "card" && status === "PROCESSING") {
    return "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
  }

  switch (status) {
    case "DELIVERED":
      return "bg-primary/15 text-secondary dark:text-primary"
    case "CANCELLED":
      return "bg-destructive/12 text-destructive"
    case "OUT_FOR_DELIVERY":
    case "READY_FOR_DELIVERY":
      return "bg-[#C6EF65]/40 text-[#16351F] dark:bg-[#C6EF65]/20 dark:text-[#C6EF65]"
    case "PROCESSING":
    case "CONFIRMED":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
    default:
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
  }
}

export function getPaymentStatusBadgeClass(status: OrderPaymentStatus) {
  switch (status) {
    case "PAID":
      return "bg-primary/15 text-secondary dark:text-primary"
    case "REFUNDED":
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
    case "REFUND_PENDING":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
    case "FAILED":
    case "REFUND_FAILED":
    case "CANCELLED":
      return "bg-destructive/12 text-destructive"
    default:
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
  }
}
