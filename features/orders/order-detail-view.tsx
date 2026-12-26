"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Store,
  XCircle,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { OrderTotals } from "./order-totals"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CancelOrderDialog,
  isCustomerOrderCancellable,
  showCancellationFeedback,
} from "@/features/orders/cancel-order-dialog"
import { cancelCustomerOrder, fetchOrderDetail } from "@/features/orders/order-api"
import {
  formatBdtMinor,
  formatOrderDate,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STEPS,
  PAYMENT_STATUS_LABELS,
} from "@/features/orders/order-formatters"
import type { ScopedOrderDetail } from "@/types/order"
import { OrderItemImage } from "./order-item-image"

export function OrderDetailView({
  orderId,
  backHref,
  mode = "customer",
}: {
  orderId: string
  backHref: string
  mode?: "customer" | "manager"
}) {
  const [order, setOrder] = useState<ScopedOrderDetail | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const cancelInProgress = useRef(false)

  function refreshOrder() {
    setOrder(null)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }

  useEffect(() => {
    let ignore = false

    async function loadOrder() {
      try {
        const data = await fetchOrderDetail(orderId)
        if (!ignore) setOrder(data)
      } catch (err) {
        if (ignore) return
        setError(
          err instanceof Error ? err.message : "Unable to load order details."
        )
      }
    }

    void loadOrder()
    return () => {
      ignore = true
    }
  }, [orderId, refreshVersion])

  async function handleConfirmCancel() {
    if (!order || cancelInProgress.current) return
    cancelInProgress.current = true
    setIsCancelling(true)
    try {
      const updated = await cancelCustomerOrder(order.id)
      showCancellationFeedback(updated)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to cancel order."
      )
    } finally {
      setCancelOpen(false)
      refreshOrder()
      cancelInProgress.current = false
      setIsCancelling(false)
    }
  }

  if (!order && !error) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-card p-6 text-center">
        <AlertCircle
          className="mx-auto size-8 text-destructive"
          aria-hidden="true"
        />
        <h1 className="mt-3 text-lg font-semibold text-foreground">
          Order unavailable
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {error || "This order could not be found."}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={refreshOrder}>
            <RefreshCw className="mr-1.5 size-4" aria-hidden="true" />
            Retry
          </Button>
          <Link href={backHref} className={buttonVariants({ variant: "default" })}>
            Back to orders
          </Link>
        </div>
      </div>
    )
  }

  const currentStepIndex = ORDER_STATUS_STEPS.findIndex(
    (step) => step.value === order.orderStatus
  )
  const canCustomerCancel =
    mode === "customer" && isCustomerOrderCancellable(order)

  return (
    <div className="@container min-w-0 space-y-6 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline dark:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-sans text-2xl font-semibold tracking-tight wrap-anywhere text-foreground sm:text-3xl">
              Order #{order.orderNumber}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOrderStatusBadgeClass(order.orderStatus)}`}
            >
              {ORDER_STATUS_LABELS[order.orderStatus]}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
            >
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Placed on {formatOrderDate(order.createdAt)} ·{" "}
            <span className="inline-flex max-w-full items-center gap-1 font-medium text-foreground">
              <Store className="size-3.5" aria-hidden="true" />
              {order.storeName}
            </span>
            {order.customerName ? ` · Customer: ${order.customerName}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshOrder}
          >
            <RefreshCw className="mr-1.5 size-4" aria-hidden="true" />
            Refresh
          </Button>
          {canCustomerCancel && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelOpen(true)}
            >
              {order.paymentMethod === "STRIPE" &&
              order.paymentStatus === "UNPAID"
                ? "Cancel checkout"
                : "Cancel order"}
            </Button>
          )}
        </div>
      </div>

      {order.orderStatus === "CANCELLED" ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <XCircle
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-foreground">Order cancelled</p>
              <p className="text-muted-foreground">
                {order.paymentStatus === "REFUNDED"
                  ? `Allocated refund of ${formatBdtMinor(order.refundSummary?.amountMinor ?? order.totalMinor)} has been completed.`
                  : order.paymentStatus === "REFUND_PENDING"
                    ? `Allocated refund of ${formatBdtMinor(order.refundSummary?.amountMinor ?? order.totalMinor)} is pending provider confirmation.`
                    : order.paymentStatus === "REFUND_FAILED"
                      ? "The refund failed. An administrator can retry it."
                      : order.paymentMethod === "COD"
                        ? "The items have been returned to the store’s inventory."
                        : "Reserved stock for this order has been released."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-foreground">
            Delivery tracking
          </h2>
          <ol className="grid gap-2 @sm:grid-cols-3 @5xl:grid-cols-6">
            {ORDER_STATUS_STEPS.map((step, index) => {
              const reached = currentStepIndex >= index
              const isCurrent = currentStepIndex === index
              return (
                <li
                  key={step.value}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
                    isCurrent
                      ? "border-secondary bg-primary/10 font-semibold text-foreground dark:border-primary"
                      : reached
                        ? "border-border bg-muted/40 font-medium text-foreground"
                        : "border-border/60 bg-background text-muted-foreground"
                  }`}
                >
                  {reached ? (
                    <CheckCircle2
                      className="size-4 shrink-0 text-secondary dark:text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="size-4 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                  )}
                  <span>{step.label}</span>
                </li>
              )
            })}
          </ol>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Package className="size-4" aria-hidden="true" />
            {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
          </h2>
          <div className="divide-y divide-border">
            {order.items.map((item) => {
              const effectiveUnitMinor =
                item.discountPriceMinor ?? item.unitPriceMinor
              return (
                <div
                  key={`${item.productId}-${item.name}`}
                  className="grid items-center gap-2 py-3 @sm:grid-cols-[minmax(0,1fr)_auto] first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <OrderItemImage imageUrl={item.imageUrl} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.qty} × {formatBdtMinor(effectiveUnitMinor)} ({item.unit})
                      </p>
                    </div>
                  </div>
                  <span className="text-right text-sm font-semibold whitespace-nowrap text-foreground tabular-nums">
                    {formatBdtMinor(item.lineTotalMinor)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <MapPin className="size-4" aria-hidden="true" />
              Delivery address
            </h2>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">
                {order.delivery.name}
              </p>
              <p>{order.delivery.phone}</p>
              <p>{order.delivery.address}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Payment & totals
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-2 text-muted-foreground">
                <span>Method</span>
                <span className="font-medium text-foreground">
                  {order.paymentMethod === "COD"
                    ? "Cash on Delivery"
                    : "Stripe Card"}
                </span>
              </div>
              <OrderTotals order={order} />
              {order.paymentSummary?.transactionId && (
                <div className="flex justify-between gap-2 pt-1 text-xs text-muted-foreground">
                  <span className="shrink-0">Charge ref</span>
                  <span className="min-w-0 text-right font-mono wrap-anywhere text-foreground">
                    {order.paymentSummary.transactionId}
                  </span>
                </div>
              )}
            </div>
          </div>

          {order.refundSummary && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <RotateCcw className="size-4" aria-hidden="true" />
                Allocated refund
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-2 text-muted-foreground">
                  <span>Status</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
                  >
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-muted-foreground">
                  <span>Refund amount</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatBdtMinor(order.refundSummary.amountMinor)}
                  </span>
                </div>
                {order.refundSummary.transactionId && (
                  <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                    <span className="shrink-0">Refund ref</span>
                    <span className="min-w-0 text-right font-mono wrap-anywhere text-foreground">
                      {order.refundSummary.transactionId}
                    </span>
                  </div>
                )}
                {order.refundSummary.failureReason && (
                  <p className="text-xs text-destructive">
                    {order.refundSummary.failureReason}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <CancelOrderDialog
        order={order}
        open={cancelOpen}
        isSubmitting={isCancelling}
        onOpenChange={(open) => {
          if (!isCancelling) setCancelOpen(open)
        }}
        onConfirm={() => void handleConfirmCancel()}
      />
    </div>
  )
}
