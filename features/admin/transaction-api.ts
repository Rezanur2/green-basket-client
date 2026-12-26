import type {
  OrderListMeta,
  OrderPaymentStatus,
  PaymentMethod,
} from "@/types/order"
import { PAYMENT_STATUS_LABELS } from "@/features/orders/order-formatters"

export const transactionStatuses = [
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
  "REFUND_FAILED",
] as const

type TransactionStatus = (typeof transactionStatuses)[number]

export interface Transaction {
  id: string
  transactionId: string | null
  orderId: string
  orderNumber: string
  customerName: string
  amountMinor: number
  currency: "BDT"
  status: TransactionStatus
  provider: PaymentMethod
  type: "CHARGE" | "REFUND"
  recordedAt: string
}

export interface TransactionQuery {
  status: TransactionStatus | "ALL"
  type: Transaction["type"] | "ALL"
  page: number
  search?: string
}

export interface TransactionPage {
  data: Transaction[]
  meta: OrderListMeta
}

export function statusLabel(status: TransactionStatus) {
  return status === "PENDING"
    ? "Unpaid / Pending"
    : PAYMENT_STATUS_LABELS[status]
}

export function canRetryRefund(record: Transaction) {
  return (
    record.type === "REFUND" &&
    record.provider === "STRIPE" &&
    record.status === "REFUND_FAILED" &&
    Boolean(record.orderId)
  )
}

export async function fetchTransactions(
  query: TransactionQuery,
  signal: AbortSignal
): Promise<TransactionPage> {
  const params = new URLSearchParams({ page: String(query.page), limit: "10" })
  if (query.status !== "ALL") params.set("status", query.status)
  if (query.type !== "ALL") params.set("type", query.type)
  if (query.search) params.set("search", query.search)
  const response = await fetch(`/api/v1/admin/transactions?${params}`, {
    credentials: "include",
    cache: "no-store",
    signal,
  })
  const body = await response.json()
  if (
    !response.ok ||
    body?.success !== true ||
    !Array.isArray(body.data) ||
    !body.data.every(
      (record: Transaction) =>
        record?.id &&
        record.orderNumber &&
        record.orderId &&
        record.currency === "BDT" &&
        Number.isSafeInteger(record.amountMinor) &&
        transactionStatuses.includes(record.status) &&
        Number.isFinite(Date.parse(record.recordedAt))
    ) ||
    body.meta?.page !== query.page ||
    !Number.isSafeInteger(body.meta.totalPages) ||
    body.meta.totalPages < 1 ||
    !Number.isSafeInteger(body.meta.total)
  ) {
    throw new Error("Unable to load transactions.")
  }
  return body
}

export async function retryRefund(orderId: string): Promise<{
  message: string
  data: { paymentStatus: OrderPaymentStatus }
}> {
  const response = await fetch(
    `/api/v1/admin/orders/${encodeURIComponent(orderId)}/refund/retry`,
    {
      method: "POST",
      credentials: "include",
    }
  )
  const body = await response.json().catch(() => null)
  if (response.status === 409) {
    throw new Error(
      body?.message ||
        "Refund status changed or this order is no longer eligible."
    )
  }
  if (!response.ok || body?.success !== true) {
    throw new Error(
      body?.message ||
        "Refund outcome unknown. Check the updated transactions before retrying."
    )
  }
  if (!body.data?.paymentStatus) {
    throw new Error(
      "Refund outcome unknown. Check the updated transactions before retrying."
    )
  }
  return body
}
