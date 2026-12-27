"use client"

import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  AlertCircle,
  Eye,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  PackageOpen,
  RefreshCw,
} from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { OrderTotals } from "./order-totals"
import { OrderFilters } from "./order-filters"
import { OrderListHeading } from "./order-list-heading"
import { OrderNumber } from "./order-number"
import { OrderItemImage } from "./order-item-image"
import { useOrderList } from "./use-order-list"
import { Skeleton } from "@/components/ui/skeleton"
import { AssignedStoreContext } from "@/features/dashboard/dashboard-shell"
import { PendingCountContext } from "@/features/dashboard/pending-count"
import { showCancellationFeedback } from "@/features/orders/cancel-order-dialog"
import {
  fetchManagerOrders,
  fetchOrderDetail,
  updateManagerOrderStatus,
} from "@/features/orders/order-api"
import {
  formatBdtMinor,
  formatOrderDate,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  NEXT_ORDER_STATUS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/features/orders/order-formatters"
import type {
  ManagerOrderListItem,
  OrderStatus,
  ScopedOrderDetail,
} from "@/types/order"

function itemLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`
}

function formatProductSummary(order: ManagerOrderListItem) {
  if (order.items.length === 0) return itemLabel(order.itemCount)
  const first = order.items[0]
  const summary = `${first.name} (${first.qty})`
  if (order.items.length === 1) return summary
  return `${summary} +${order.items.length - 1} more`
}

function isManagerOrderClosed(order: ManagerOrderListItem) {
  return order.orderStatus === "DELIVERED" || order.orderStatus === "CANCELLED"
}

function isUnpaidStripeBlocked(order: ManagerOrderListItem) {
  return order.paymentMethod === "STRIPE" && order.paymentStatus !== "PAID"
}

function canManagerCancelOrder(order: ManagerOrderListItem) {
  if (isManagerOrderClosed(order) || isUnpaidStripeBlocked(order)) {
    return false
  }
  return order.orderStatus === "PENDING" || order.orderStatus === "CONFIRMED"
}

export function ManagerOrdersView() {
  const { refresh: refreshPending, beginReport, invalidate } = useContext(PendingCountContext)
  const assignedStore = useContext(AssignedStoreContext)
  const storeId = assignedStore?.id
  const storeName = assignedStore?.name
  const storeIsActive = assignedStore?.isActive
  const needsPendingRefresh = useRef(false)

  const loadOrders = useCallback(async (query: Parameters<typeof fetchManagerOrders>[0]) => {
    // Use the actual reload query, even if filters changed during a mutation.
    if (query.status !== "PENDING" || query.search) {
      if (needsPendingRefresh.current) {
        needsPendingRefresh.current = false
        refreshPending()
      }
      return fetchManagerOrders(query)
    }

    // A cancelled Pending request leaves the next query responsible for the count.
    needsPendingRefresh.current = true
    const report = beginReport()
    let pending: number | null = null
    try {
      const result = await fetchManagerOrders(query)
      if (result.orders[0]?.storeId === storeId) pending = result.meta.total
      return result
    } finally {
      if (!query.signal?.aborted) {
        needsPendingRefresh.current = false
        report(pending)
      }
    }
  }, [storeId, beginReport, refreshPending])

  const {
    orders, meta, statusFilter, searchQuery, searchInput, setSearchInput,
    isLoading, error, changeStatus, resetFilters, changePage, refreshOrders: reloadOrders,
  } = useOrderList(loadOrders)

  function refreshOrders() {
    invalidate()
    needsPendingRefresh.current = true
    reloadOrders()
  }

  const hasActiveFilters = Boolean(statusFilter || searchQuery)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)

  const [pendingAction, setPendingAction] = useState<{
    order: ManagerOrderListItem
    kind: "COD_DELIVER" | "CANCEL"
  } | null>(null)

  const [detailOrder, setDetailOrder] = useState<ScopedOrderDetail | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const mutationInProgress = useRef(false)

  useEffect(() => {
    if (!detailId) return
    let ignore = false

    async function loadDetail(id: string) {
      try {
        const detail = await fetchOrderDetail(id)
        if (!ignore) setDetailOrder(detail)
      } catch (err) {
        if (ignore) return
        setDetailId(null)
        toast.error(
          err instanceof Error ? err.message : "Unable to load order details."
        )
      }
    }

    void loadDetail(detailId)
    return () => {
      ignore = true
    }
  }, [detailId])

  async function handleTransition(
    order: ManagerOrderListItem,
    nextStatus: OrderStatus,
    codCollected?: boolean
  ) {
    if (mutationInProgress.current) return
    mutationInProgress.current = true
    setUpdatingOrderId(order.id)
    try {
      const updated = await updateManagerOrderStatus(order.id, {
        nextStatus,
        ...(codCollected !== undefined ? { codCollected } : {}),
      })
      if (updated.orderStatus === "CANCELLED") {
        showCancellationFeedback(updated)
      } else {
        toast.success(
          codCollected
            ? `Order #${order.orderNumber} delivered and COD payment recorded.`
            : `Order #${order.orderNumber} moved to ${ORDER_STATUS_LABELS[nextStatus]}.`
        )
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update order status."
      )
    } finally {
      refreshOrders()
      setPendingAction(null)
      mutationInProgress.current = false
      setUpdatingOrderId(null)
    }
  }

  function onAdvanceClick(order: ManagerOrderListItem) {
    const nextStatus = NEXT_ORDER_STATUS[order.orderStatus]
    if (!nextStatus) return

    if (
      nextStatus === "DELIVERED" &&
      order.paymentMethod === "COD" &&
      order.paymentStatus === "UNPAID"
    ) {
      setPendingAction({ order, kind: "COD_DELIVER" })
      return
    }

    void handleTransition(order, nextStatus)
  }

  function renderOrderActions(order: ManagerOrderListItem) {
    const closed = isManagerOrderClosed(order)
    const unpaidStripe = isUnpaidStripeBlocked(order)
    const nextStatus = NEXT_ORDER_STATUS[order.orderStatus]
    const canCancel = canManagerCancelOrder(order)
    const isMutating = Boolean(updatingOrderId)

    return (
      <div className="flex flex-wrap items-center gap-1.5 @max-5xl:[&>span]:order-first @max-5xl:[&>span]:w-full @5xl:flex-nowrap">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs @max-5xl:h-10 @max-5xl:flex-1"
          title="Order details"
          aria-label={`View order #${order.orderNumber}`}
          disabled={isMutating}
          onClick={() => setDetailId(order.id)}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          Details
        </Button>

        {closed ? (
          <span className="text-xs text-muted-foreground">Closed</span>
        ) : unpaidStripe ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-xs font-medium whitespace-nowrap text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
            <Lock className="size-3" aria-hidden="true" />
            Awaiting Stripe payment
          </span>
        ) : (
          <>
            {nextStatus && (
              <Select
                modal={false}
                value={order.orderStatus}
                disabled={isMutating}
                onValueChange={(value) => {
                  if (value === nextStatus) {
                    onAdvanceClick(order)
                  }
                }}
              >
                <SelectTrigger
                  aria-label={`Update order ${order.orderNumber} status`}
                  className="h-8 w-36 gap-1 px-2 text-xs @max-5xl:order-first @max-5xl:h-10 @max-5xl:w-full"
                >
                  <SelectValue>{ORDER_STATUS_LABELS[order.orderStatus]}</SelectValue>
                </SelectTrigger>

                <SelectContent align="end" alignItemWithTrigger={false} className="min-w-44">
                  <SelectItem value={order.orderStatus}>
                    {ORDER_STATUS_LABELS[order.orderStatus]}
                  </SelectItem>
                  <SelectItem value={nextStatus}>
                    {ORDER_STATUS_LABELS[nextStatus]}
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
            {canCancel && (
              <Button
                variant="destructive"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-xs @max-5xl:h-10 @max-5xl:flex-1"
                title="Cancel order"
                aria-label={`Cancel order #${order.orderNumber}`}
                disabled={isMutating}
                onClick={() => setPendingAction({ order, kind: "CANCEL" })}
              >
                <XCircle className="size-3.5" aria-hidden="true" />
                Cancel
              </Button>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <div className="@container min-w-0 space-y-6 wrap-anywhere">
      <div>
        <OrderListHeading title="Manage Orders" isLoading={isLoading} refreshOrders={refreshOrders} />
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="sm:hidden">Track and update store orders.</span>
          <span className="hidden sm:inline">
            {storeName ? `Track and update orders for ${storeName}.` : "Track and update store orders."}
          </span>
        </p>
      </div>

      <OrderFilters
        search={searchInput}
        onSearch={setSearchInput}
        placeholder="Search by order number or customer"
        mobilePlaceholder="Search order number or customer"
        statusFilter={statusFilter}
        changeStatus={changeStatus}
      />

      {storeIsActive === false && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Your assigned store is currently inactive. You can continue fulfilling pre-existing orders here, while new customer orders and product edits remain paused.
          </p>
        </div>
      )}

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
            {searchQuery && statusFilter
              ? "No matching orders"
              : searchQuery
                ? "No orders match your search"
                : statusFilter
                  ? `No ${ORDER_STATUS_LABELS[statusFilter].toLowerCase()} orders`
                  : "No incoming orders yet"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try adjusting your search or status filter to view assigned store orders."
              : "Orders placed for your store will appear here for fulfillment."}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" className="mt-4" onClick={resetFilters}>
              Reset filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-border bg-card @5xl:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border bg-muted/30 text-xs text-muted-foreground [&_th]:font-medium">
                <tr>
                  <th className="px-2 py-2.5">Order ID</th>
                  <th className="px-2 py-2.5">Customer</th>
                  <th className="hidden px-2 py-2.5 @[74rem]:table-cell">Products</th>
                  <th className="hidden px-2 py-2.5 @[74rem]:table-cell">Date</th>
                  <th className="px-2 py-2.5">Total</th>
                  <th className="px-2 py-2.5">Payment</th>
                  <th className="px-2 py-2.5">Order status</th>
                  <th className="w-px px-2 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/20">
                    <td className="px-2 py-2.5 align-middle">
                      <OrderNumber orderNumber={order.orderNumber} />
                      <p className="text-xs text-muted-foreground @[74rem]:hidden">{formatOrderDate(order.createdAt)}</p>
                    </td>
                    <td className="min-w-24 max-w-40 px-2 py-2.5 align-middle font-medium text-foreground wrap-anywhere">
                      <span title={order.customerName} className="line-clamp-2">
                        {order.customerName}
                      </span>
                      <span className="line-clamp-1 text-xs font-normal text-muted-foreground @[74rem]:hidden" title={formatProductSummary(order)}>
                        {formatProductSummary(order)}
                      </span>
                    </td>
                    <td className="hidden min-w-24 max-w-40 px-2 py-2.5 align-middle text-xs text-muted-foreground @[74rem]:table-cell">
                      <span title={formatProductSummary(order)} className="line-clamp-2 wrap-anywhere">
                        {formatProductSummary(order)}
                      </span>
                    </td>
                    <td className="hidden px-2 py-2.5 align-middle whitespace-nowrap text-muted-foreground @[74rem]:table-cell">
                      {formatOrderDate(order.createdAt)}
                    </td>
                    <td className="px-2 py-2.5 align-middle font-semibold whitespace-nowrap text-foreground tabular-nums">
                      {formatBdtMinor(order.totalMinor)}
                    </td>
                    <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                      <span className="block text-xs text-muted-foreground">{order.paymentMethod}</span>
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
                      >
                        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${getOrderStatusBadgeClass(order.orderStatus)}`}
                      >
                        {ORDER_STATUS_LABELS[order.orderStatus]}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                      {renderOrderActions(order)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 @2xl:grid-cols-2 @5xl:hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-[1_0_12rem] text-muted-foreground">
                    <OrderNumber orderNumber={order.orderNumber} />
                    <p className="text-base font-semibold text-foreground">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatOrderDate(order.createdAt)} · {itemLabel(order.itemCount)}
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
                    {order.paymentMethod} ·{" "}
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
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 @sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Page {meta.page} of {meta.totalPages} · {meta.total} total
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

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !updatingOrderId) setPendingAction(null)
        }}
      >
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto wrap-anywhere">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === "COD_DELIVER"
                ? `Confirm COD collection for #${pendingAction.order.orderNumber}?`
                : `Cancel order #${pendingAction?.order.orderNumber}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === "COD_DELIVER"
                ? `Confirm that ${formatBdtMinor(pendingAction.order.totalMinor)} was collected in cash. This will mark the order Delivered and record payment as Paid.`
                : pendingAction?.order.paymentMethod === "STRIPE" &&
                    pendingAction.order.paymentStatus === "PAID"
                  ? `This will cancel only order #${pendingAction.order.orderNumber}, restore its stock, and initiate an allocated Stripe refund of ${formatBdtMinor(pendingAction.order.totalMinor)}.`
                  : `This will cancel order #${pendingAction?.order.orderNumber} and restore its items to store stock.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(updatingOrderId)}>
              Back
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(updatingOrderId)}
              onClick={(event) => {
                event.preventDefault()
                if (!pendingAction) return
                if (pendingAction.kind === "COD_DELIVER") {
                  void handleTransition(pendingAction.order, "DELIVERED", true)
                } else {
                  void handleTransition(pendingAction.order, "CANCELLED")
                }
              }}
              className={
                pendingAction?.kind === "CANCEL"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : undefined
              }
            >
              {updatingOrderId
                ? "Updating..."
                : pendingAction?.kind === "COD_DELIVER"
                  ? "Confirm collection & deliver"
                  : "Confirm cancellation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(detailId)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailId(null)
            setDetailOrder(null)
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto wrap-anywhere sm:max-w-xl">
          {!detailOrder || detailOrder.id !== detailId ? (
            <DialogHeader className="pr-8">
              <DialogTitle>Loading order details</DialogTitle>
              <Skeleton className="mt-3 h-24 w-full" />
            </DialogHeader>
          ) : (
            <>
              <DialogHeader className="min-w-0 pr-8">
                <DialogTitle className="leading-snug">Order #{detailOrder.orderNumber}</DialogTitle>
                <DialogDescription>
                  {detailOrder.customerName || detailOrder.delivery.name} ·{" "}
                  {formatOrderDate(detailOrder.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="min-w-0 space-y-4 text-sm">
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${getOrderStatusBadgeClass(detailOrder.orderStatus)}`}
                  >
                    {ORDER_STATUS_LABELS[detailOrder.orderStatus]}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${getPaymentStatusBadgeClass(detailOrder.paymentStatus)}`}
                  >
                    {detailOrder.paymentMethod} ·{" "}
                    {PAYMENT_STATUS_LABELS[detailOrder.paymentStatus]}
                  </span>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="font-semibold text-foreground">Delivery</p>
                  <p className="text-muted-foreground">
                    {detailOrder.delivery.name} · {detailOrder.delivery.phone}
                  </p>
                  <p className="text-muted-foreground">
                    {detailOrder.delivery.address}
                  </p>
                </div>

                <div className="divide-y divide-border rounded-lg border border-border p-3">
                  {detailOrder.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.name}`}
                      className="flex items-center gap-2 py-2 first:pt-0 last:pb-0"
                    >
                      <OrderItemImage imageUrl={item.imageUrl} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.qty} × {formatBdtMinor(item.discountPriceMinor ?? item.unitPriceMinor)} ({item.unit})
                        </p>
                      </div>
                      <span className="shrink-0 font-medium whitespace-nowrap tabular-nums">
                        {formatBdtMinor(item.lineTotalMinor)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-3">
                    <OrderTotals order={detailOrder} />
                  </div>
                </div>

                {detailOrder.refundSummary && (
                  <div className="rounded-lg border border-border p-3">
                    <p className="font-semibold text-foreground">
                      Allocated refund:{" "}
                      {PAYMENT_STATUS_LABELS[detailOrder.paymentStatus]} (
                      {formatBdtMinor(detailOrder.refundSummary.amountMinor)})
                    </p>
                    {detailOrder.refundSummary.failureReason && (
                      <p className="mt-1 text-xs text-destructive">
                        {detailOrder.refundSummary.failureReason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
