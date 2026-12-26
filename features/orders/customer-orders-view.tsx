"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { toast } from "sonner"
import {
  AlertCircle,
  Eye,
  XCircle,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  RefreshCw,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { OrderFilters } from "./order-filters"
import { OrderListHeading } from "./order-list-heading"
import { OrderNumber } from "./order-number"
import { useOrderList } from "./use-order-list"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CancelOrderDialog,
  isCustomerOrderCancellable,
  showCancellationFeedback,
} from "@/features/orders/cancel-order-dialog"
import { cancelCustomerOrder, fetchMyOrders } from "@/features/orders/order-api"
import {
  formatBdtMinor,
  formatOrderDate,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/features/orders/order-formatters"
import type { CustomerOrderListItem } from "@/types/order"

export function CustomerOrdersView() {
  const {
    orders, meta, statusFilter, isLoading, error,
    changeStatus, changePage, refreshOrders,
  } = useOrderList(fetchMyOrders)
  const [search, setSearch] = useState("")
  const searchTerm = search.trim().toLowerCase()
  const matchingOrders = orders.filter((order) =>
    `#${order.orderNumber} ${order.storeName}`.toLowerCase().includes(searchTerm)
  )
  const [cancelTarget, setCancelTarget] =
    useState<CustomerOrderListItem | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const cancelInProgress = useRef(false)

  async function handleConfirmCancel() {
    if (!cancelTarget || cancelInProgress.current) return
    cancelInProgress.current = true
    setIsCancelling(true)
    try {
      const updated = await cancelCustomerOrder(cancelTarget.id)
      showCancellationFeedback(updated)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to cancel order."
      )
    } finally {
      refreshOrders()
      setCancelTarget(null)
      cancelInProgress.current = false
      setIsCancelling(false)
    }
  }

  function renderOrderActions(order: CustomerOrderListItem) {
    return (
      <div className="flex items-center gap-1.5 @max-[54rem]:*:h-10 @max-[54rem]:*:flex-1">
        <Link
          href={`/dashboard/customer/orders/${order.id}`}
          aria-label={`View order #${order.orderNumber}`}
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "h-8 gap-1.5 px-2.5 text-xs",
          })}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          Details
        </Link>
        {isCustomerOrderCancellable(order) && (
          <Button
            variant="destructive"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-xs"
            aria-label={`Cancel order #${order.orderNumber}`}
            disabled={isCancelling}
            onClick={() => setCancelTarget(order)}
          >
            <XCircle className="size-3.5" aria-hidden="true" />
            Cancel
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="@container min-w-0 space-y-6 wrap-anywhere">
      <div>
        <OrderListHeading title="My Orders" isLoading={isLoading} refreshOrders={refreshOrders} />
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="sm:hidden">Track and manage your orders.</span>
          <span className="hidden sm:inline">Track deliveries, review payments and manage cancellations.</span>
        </p>
      </div>

      <OrderFilters
        search={search}
        onSearch={setSearch}
        placeholder="Search this page by order ID or store"
        mobilePlaceholder="Search order ID or store"
        statusFilter={statusFilter}
        changeStatus={changeStatus}
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-card p-8 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <p className="mt-3 font-medium text-foreground">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={refreshOrders}
          >
            <RefreshCw className="mr-1.5 size-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <PackageOpen
            className="mx-auto size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            {statusFilter
              ? `No ${ORDER_STATUS_LABELS[statusFilter].toLowerCase()} orders`
              : "No orders have been placed yet"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {statusFilter
              ? "Try switching the status filter or browse the shop for fresh groceries."
              : "Explore local stores and place your first order."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {statusFilter && (
              <Button
                variant="outline"
                onClick={() => changeStatus("")}
              >
                Show all orders
              </Button>
            )}
            <Link href="/shop" className={buttonVariants()}>
              Browse shop
            </Link>
          </div>
        </div>
      ) : (
        <>
          {matchingOrders.length === 0 && (
            <p role="status" className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              No matching orders on this page.
            </p>
          )}
          <div hidden={!matchingOrders.length} className="hidden overflow-x-auto rounded-xl border border-border bg-card @[54rem]:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border bg-muted/30 text-xs text-muted-foreground [&_th]:font-medium">
                <tr>
                  <th className="py-2.5 pr-2 pl-4">Order ID</th>
                  <th className="px-2 py-2.5">Store</th>
                  <th className="hidden px-2 py-2.5 @[60rem]:table-cell">Date</th>
                  <th className="px-2 py-2.5">Amount</th>
                  <th className="px-2 py-2.5">Payment status</th>
                  <th className="px-2 py-2.5">Order status</th>
                  <th className="w-px py-2.5 pr-4 pl-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {matchingOrders.map((order) => {
                  return (
                    <tr key={order.id} className="hover:bg-muted/20">
                      <td className="py-2.5 pr-2 pl-4 align-middle">
                        <OrderNumber orderNumber={order.orderNumber} />
                        <p className="text-xs text-muted-foreground @[60rem]:hidden">{formatOrderDate(order.createdAt)}</p>
                      </td>
                      <td className="min-w-24 max-w-40 px-2 py-2.5 align-middle font-medium text-foreground">
                        <span title={order.storeName} className="line-clamp-2">
                          {order.storeName}
                        </span>
                      </td>
                      <td className="hidden px-2 py-2.5 align-middle whitespace-nowrap text-muted-foreground @[60rem]:table-cell">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="px-2 py-2.5 align-middle font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {formatBdtMinor(order.totalMinor)}
                      </td>
                      <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
                        >
                          {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getOrderStatusBadgeClass(order.orderStatus)}`}
                        >
                          {ORDER_STATUS_LABELS[order.orderStatus]}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 pl-2 align-middle whitespace-nowrap">
                        {renderOrderActions(order)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 @2xl:grid-cols-2 @[54rem]:hidden">
            {matchingOrders.map((order) => {
              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-[1_0_12rem] text-muted-foreground">
                      <OrderNumber orderNumber={order.orderNumber} />
                      <p className="text-base font-semibold text-foreground">
                        {order.storeName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatOrderDate(order.createdAt)}
                      </p>
                    </div>
                    <p className="shrink-0 pt-1 text-sm font-semibold whitespace-nowrap text-foreground tabular-nums">
                      {formatBdtMinor(order.totalMinor)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
                    >
                      {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getOrderStatusBadgeClass(order.orderStatus, "card")}`}
                    >
                      {ORDER_STATUS_LABELS[order.orderStatus]}
                    </span>
                  </div>
                  <div className="mt-auto border-t border-border pt-2.5">
                    {renderOrderActions(order)}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 @sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Page {meta.page} of {meta.totalPages} · {searchTerm ? `Matches on this page: ${matchingOrders.length}` : `${meta.total} total`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page <= 1}
                onClick={() => changePage(meta.page - 1)}
              >
                <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page >= meta.totalPages}
                onClick={() => changePage(meta.page + 1)}
              >
                Next
                <ChevronRight className="ml-1 size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}

      <CancelOrderDialog
        order={cancelTarget}
        open={Boolean(cancelTarget)}
        isSubmitting={isCancelling}
        onOpenChange={(open) => {
          if (!open && !isCancelling) setCancelTarget(null)
        }}
        onConfirm={() => void handleConfirmCancel()}
      />
    </div>
  )
}
