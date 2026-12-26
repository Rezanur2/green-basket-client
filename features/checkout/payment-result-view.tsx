"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Store,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useCart } from "@/features/cart/cart-context"
import {
  clearPendingCheckoutIfMatches,
  isSafeStripeCheckoutUrl,
  isValidPaymentStatusData,
} from "@/features/checkout/checkout-storage"
import { authClient } from "@/lib/auth-client"
import type { PaymentStatusApiResponse, PaymentStatusData } from "@/types/order"

const MAX_STATUS_POLLS = 4
const STATUS_POLL_INTERVAL_MS = 2500

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

function formatDateTime(isoValue: string | null) {
  if (!isoValue) return "Pending confirmation"
  const parsed = new Date(isoValue)
  if (Number.isNaN(parsed.getTime())) return "Pending confirmation"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed)
}

interface StatusCardProps {
  icon: ReactNode
  iconClassName: string
  badge?: string
  badgeClassName?: string
  title: string
  description: string
  children?: ReactNode
  actions: ReactNode
}

function StatusCard({
  icon,
  iconClassName,
  badge,
  badgeClassName,
  title,
  description,
  children,
  actions,
}: StatusCardProps) {
  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <Card className="overflow-hidden border-border shadow-xs">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div
                className={`grid size-12 place-items-center rounded-full ${iconClassName}`}
              >
                {icon}
              </div>
              {badge && (
                <span
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${badgeClassName ?? "bg-muted text-foreground"}`}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {badge}
                </span>
              )}
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                {description}
              </p>
            </div>
            {children}
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {actions}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

interface PaymentResultViewProps {
  variant: "success" | "fail" | "cancel"
  checkoutId?: string
  orderId?: string
}

function PaymentResultSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <span className="sr-only">Verifying payment status</span>
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-center space-y-3 text-center">
          <Skeleton className="size-12 rounded-full" />
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="mt-6 space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="flex justify-center gap-3 pt-2">
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
          </div>
        </div>
      </Card>
    </div>
  )
}

export function PaymentResultView({
  variant,
  checkoutId,
  orderId,
}: PaymentResultViewProps) {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const { refreshCart } = useCart()

  const user = session?.user
  const isCustomer = user?.role === "CUSTOMER"
  const accountKey = user?.id && isCustomer ? user.id : null

  const trimmedCheckoutId = checkoutId?.trim() || ""
  const trimmedOrderId = orderId?.trim() || ""
  const hasLookupIdentifier = Boolean(trimmedCheckoutId || trimmedOrderId)

  const [statusData, setStatusData] = useState<PaymentStatusData | null>(null)
  const [loading, setLoading] = useState(hasLookupIdentifier)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [pollCount, setPollCount] = useState(0)
  const [reloadTick, setReloadTick] = useState(0)
  const [isReconciling, setIsReconciling] = useState(false)
  const [reconcileNotice, setReconcileNotice] = useState<string | null>(null)

  const cartRefreshedRef = useRef<string | null>(null)
  const activeAccountRef = useRef<string | null>(accountKey)
  const requestSeqRef = useRef(0)
  const reconcilingRef = useRef(false)

  const queryParams = new URLSearchParams()
  if (trimmedCheckoutId) queryParams.set("checkoutId", trimmedCheckoutId)
  if (trimmedOrderId) queryParams.set("orderId", trimmedOrderId)
  const queryString = queryParams.toString()
  const loginRedirectPath = `/login?next=${encodeURIComponent(
    `/${variant}${queryString ? `?${queryString}` : ""}`
  )}`

  useEffect(() => {
    if (isPending || user) return
    router.replace(loginRedirectPath)
  }, [isPending, user, router, loginRedirectPath])

  useEffect(() => {
    activeAccountRef.current = accountKey
    requestSeqRef.current += 1
    reconcilingRef.current = false

    let ignore = false
    const requestAccount = accountKey
    const requestSeq = requestSeqRef.current

    async function loadPaymentStatus() {
      if (!requestAccount || !hasLookupIdentifier) {
        if (!ignore) {
          setStatusData(null)
          setErrorMessage(null)
          setNotFound(false)
          setLoading(false)
        }
        return
      }

      if (pollCount === 0) {
        setLoading(true)
        setStatusData(null)
      }
      setErrorMessage(null)
      setNotFound(false)
      setReconcileNotice(null)

      const endpoint = trimmedOrderId
        ? `/api/v1/orders/${encodeURIComponent(trimmedOrderId)}/payment-status${
            trimmedCheckoutId
              ? `?checkoutId=${encodeURIComponent(trimmedCheckoutId)}`
              : ""
          }`
        : `/api/v1/orders/checkout/${encodeURIComponent(trimmedCheckoutId)}/payment-status`

      try {
        const response = await fetch(endpoint, {
          credentials: "include",
          cache: "no-store",
        })

        if (
          ignore ||
          requestAccount !== activeAccountRef.current ||
          requestSeq !== requestSeqRef.current
        ) {
          return
        }

        if (response.status === 401) {
          router.replace(loginRedirectPath)
          return
        }

        const body = (await response
          .json()
          .catch(() => ({}))) as PaymentStatusApiResponse

        if (
          ignore ||
          requestAccount !== activeAccountRef.current ||
          requestSeq !== requestSeqRef.current
        ) {
          return
        }

        if (response.status === 400 || response.status === 404) {
          setNotFound(true)
          setStatusData(null)
          return
        }

        if (!response.ok || !isValidPaymentStatusData(body.data)) {
          setErrorMessage(
            body.message || "Unable to verify your payment status right now."
          )
          return
        }

        setStatusData(body.data)
      } catch {
        if (
          !ignore &&
          requestAccount === activeAccountRef.current &&
          requestSeq === requestSeqRef.current
        ) {
          setErrorMessage(
            "Unable to reach the server to verify your payment status."
          )
        }
      } finally {
        if (
          !ignore &&
          requestAccount === activeAccountRef.current &&
          requestSeq === requestSeqRef.current
        ) {
          setLoading(false)
        }
      }
    }

    if (!isPending) {
      void Promise.resolve().then(() => {
        if (!ignore) {
          void loadPaymentStatus()
        }
      })
    }

    return () => {
      ignore = true
    }
  }, [
    isPending,
    accountKey,
    hasLookupIdentifier,
    trimmedOrderId,
    trimmedCheckoutId,
    router,
    loginRedirectPath,
    pollCount,
    reloadTick,
  ])

  const isConfirmedPaid = Boolean(
    statusData &&
    (statusData.orders.length > 0
      ? statusData.orders.every(
          (order) =>
            order.paymentStatus === "PAID" && order.stockState === "FINALIZED"
        )
      : statusData.paymentStatus === "PAID" &&
        statusData.stockState === "FINALIZED")
  )

  const isPayablePending = Boolean(
    statusData &&
    statusData.paymentStatus === "UNPAID" &&
    statusData.stockState === "RESERVED" &&
    statusData.orderStatus !== "CANCELLED"
  )

  const isPolling =
    variant === "success" &&
    isPayablePending &&
    pollCount < MAX_STATUS_POLLS &&
    !isReconciling

  // Bounded read-only polling on /success for delayed webhooks.
  useEffect(() => {
    if (!isPolling) return

    const timer = window.setTimeout(() => {
      setPollCount((prev) => prev + 1)
    }, STATUS_POLL_INTERVAL_MS)

    return () => window.clearTimeout(timer)
  }, [isPolling, pollCount])

  // Refresh cart and clear matching stored pending checkout once payment is verified PAID.
  useEffect(() => {
    if (!statusData || !accountKey) return
    if (isConfirmedPaid) {
      if (cartRefreshedRef.current === statusData.checkoutId) return
      cartRefreshedRef.current = statusData.checkoutId
      clearPendingCheckoutIfMatches(accountKey, statusData.checkoutId)
      void refreshCart()
      return
    }
    if (
      statusData.stockState === "RESTORED" ||
      statusData.orderStatus === "CANCELLED"
    ) {
      clearPendingCheckoutIfMatches(accountKey, statusData.checkoutId)
    }
  }, [isConfirmedPaid, statusData, accountKey, refreshCart])

  async function handleReconcile(redirectIfOpen: boolean) {
    const firstOrderId = statusData?.orders[0]?.id || trimmedOrderId
    if (!firstOrderId || !accountKey || reconcilingRef.current) return

    const requestAccount = accountKey
    const requestSeq = ++requestSeqRef.current
    reconcilingRef.current = true
    setIsReconciling(true)
    setReconcileNotice(null)
    setErrorMessage(null)

    try {
      const response = await fetch(
        `/api/v1/orders/${encodeURIComponent(firstOrderId)}/reconcile`,
        {
          method: "POST",
          credentials: "include",
        }
      )

      if (
        requestAccount !== activeAccountRef.current ||
        requestSeq !== requestSeqRef.current
      ) {
        return
      }

      if (response.status === 401) {
        router.replace(loginRedirectPath)
        return
      }

      const body = (await response
        .json()
        .catch(() => ({}))) as PaymentStatusApiResponse

      if (
        requestAccount !== activeAccountRef.current ||
        requestSeq !== requestSeqRef.current
      ) {
        return
      }

      if (!response.ok || !isValidPaymentStatusData(body.data)) {
        const message =
          body.message || "Unable to verify checkout status with Stripe."
        setReconcileNotice(message)
        toast.error(message)
        return
      }

      setStatusData(body.data)

      if (
        body.data.paymentStatus === "PAID" &&
        body.data.stockState === "FINALIZED"
      ) {
        toast.success("Payment verified and confirmed!")
        return
      }

      if (redirectIfOpen) {
        if (isSafeStripeCheckoutUrl(body.data.checkoutUrl)) {
          window.location.assign(body.data.checkoutUrl)
          return
        }
        if (body.data.recoveryRequired) {
          setReconcileNotice(
            "Your checkout session requires recovery. Please wait a moment and try checking status again."
          )
          return
        }
        if (
          body.data.stockState === "RESTORED" ||
          body.data.orderStatus === "CANCELLED"
        ) {
          toast.info(
            "This checkout session expired. Your cart items remain saved."
          )
          return
        }
        setReconcileNotice(
          "Unable to open the Stripe payment page right now. Please try again."
        )
      } else if (body.data.recoveryRequired) {
        setReconcileNotice(
          "Stripe has not confirmed this checkout yet. Your reservation is preserved while recovery completes."
        )
      }
    } catch {
      if (
        requestAccount === activeAccountRef.current &&
        requestSeq === requestSeqRef.current
      ) {
        setReconcileNotice(
          "Connection interrupted while checking payment status. Please try again."
        )
      }
    } finally {
      if (
        requestAccount === activeAccountRef.current &&
        requestSeq === requestSeqRef.current
      ) {
        reconcilingRef.current = false
        setIsReconciling(false)
      }
    }
  }

  if (isPending || !user || (isCustomer && loading && !statusData)) {
    return <PaymentResultSkeleton />
  }

  if (!isCustomer) {
    return (
      <StatusCard
        icon={<ShieldAlert className="size-6" aria-hidden="true" />}
        iconClassName="bg-primary/10 text-secondary dark:text-primary"
        title="Customer access only"
        description="Only customer accounts can view checkout payment status."
        actions={
          <Link
            href="/shop"
            className={buttonVariants({ className: "h-10 px-6" })}
          >
            Back to Shop
          </Link>
        }
      />
    )
  }

  if (!hasLookupIdentifier || notFound) {
    return (
      <StatusCard
        icon={<AlertCircle className="size-6" aria-hidden="true" />}
        iconClassName="bg-muted text-muted-foreground"
        title="Payment record not found"
        description={
          !hasLookupIdentifier
            ? "This payment status link is missing a valid checkout reference. No payment or order state was changed."
            : "We could not find a matching checkout under your account."
        }
        actions={
          <>
            <Link
              href="/cart"
              className={buttonVariants({ className: "h-10 px-5" })}
            >
              Back to My Cart
            </Link>
            <Link
              href="/shop"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-5",
              })}
            >
              Continue Shopping
            </Link>
          </>
        }
      />
    )
  }

  if (errorMessage && !statusData) {
    return (
      <StatusCard
        icon={<AlertCircle className="size-6" aria-hidden="true" />}
        iconClassName="bg-destructive/10 text-destructive"
        title="Unable to verify payment status"
        description={errorMessage}
        actions={
          <>
            <Button
              type="button"
              onClick={() => {
                setPollCount(0)
                setReloadTick((prev) => prev + 1)
              }}
              className="h-10 gap-1.5 px-5"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry Verification
            </Button>
            <Link
              href="/cart"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-5",
              })}
            >
              Back to My Cart
            </Link>
          </>
        }
      />
    )
  }

  if (!statusData) {
    return <PaymentResultSkeleton />
  }

  const totalMinor = statusData.orders.reduce(
    (sum, order) => sum + order.totalMinor,
    0
  )
  const totalDiscountMinor = statusData.orders.reduce(
    (sum, order) => sum + order.discountMinor,
    0
  )
  const primaryOrderNumber =
    statusData.orders[0]?.orderNumber || statusData.checkoutId

  // 1. Server-verified PAID / FINALIZED outcome (always takes precedence over URL).
  if (isConfirmedPaid) {
    return (
      <StatusCard
        icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
        iconClassName="bg-[#E8F4E7] text-primary dark:bg-primary/15"
        badge="Verified · Paid"
        badgeClassName="bg-[#E8F4E7] text-secondary dark:bg-primary/15 dark:text-primary"
        title="Payment confirmed"
        description="Your payment has been verified and partner stores are preparing your chilled grocery delivery."
        actions={
          <>
            <Link
              href="/dashboard/customer"
              className={buttonVariants({
                className: "h-10 w-full gap-1.5 px-6 sm:w-auto",
              })}
            >
              Go to Dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/shop"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 w-full px-6 sm:w-auto",
              })}
            >
              Continue Shopping
            </Link>
          </>
        }
      >
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/40 p-4 text-center sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Transaction ID</p>
            <p className="mt-0.5 font-mono text-xs font-semibold break-all text-foreground">
              {statusData.transactionId || "Verified"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Payment date & time</p>
            <p className="mt-0.5 text-xs font-semibold text-foreground">
              {formatDateTime(statusData.paidAt)}
            </p>
          </div>
          <div className="min-w-0 sm:text-right">
            <p className="text-xs text-muted-foreground">Total paid</p>
            <p className="mt-0.5 text-base font-semibold text-primary tabular-nums">
              {currency.format(totalMinor / 100)}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Store-wise order breakdown
            </h2>
            <span className="text-xs text-muted-foreground">
              {statusData.orders.length}{" "}
              {statusData.orders.length === 1 ? "store order" : "store orders"}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {statusData.orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-border bg-card p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Store className="size-4 text-primary" aria-hidden="true" />
                    {order.storeName}
                  </span>
                  <span className="font-mono text-xs text-secondary dark:text-primary">
                    #{order.orderNumber}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted-foreground">
                  <p className="min-w-0 flex-1">
                    {order.items
                      .map((item) => `${item.name} (×${item.qty})`)
                      .join(", ")}{" "}
                    · Delivery {currency.format(order.deliveryFeeMinor / 100)}
                  </p>
                  <span className="shrink-0 font-semibold text-foreground tabular-nums">
                    {currency.format(order.totalMinor / 100)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-sm">
            {totalDiscountMinor > 0 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Included discount savings</span>
                <span className="font-medium text-secondary tabular-nums dark:text-primary">
                  -{currency.format(totalDiscountMinor / 100)}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="font-semibold text-foreground">
                Total paid amount
              </span>
              <span className="text-xl font-semibold text-foreground tabular-nums">
                {currency.format(totalMinor / 100)}
              </span>
            </div>
          </div>
        </div>
      </StatusCard>
    )
  }

  // 2. Server-verified UNPAID + RESERVED (still open / awaiting webhook / cancelled navigation).
  if (isPayablePending) {
    const isSuccessProcessing = variant === "success"

    return (
      <StatusCard
        icon={
          isPolling || isReconciling ? (
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-6" aria-hidden="true" />
          )
        }
        iconClassName="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
        badge={
          isSuccessProcessing
            ? "Confirming Payment"
            : variant === "cancel"
              ? "Payment Cancelled · Unpaid"
              : "Payment Pending · Unpaid"
        }
        badgeClassName="bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        title={
          isSuccessProcessing
            ? "Verifying your payment"
            : variant === "cancel"
              ? "Payment was cancelled"
              : "Payment not completed yet"
        }
        description={
          isSuccessProcessing
            ? "We have not received final confirmation from Stripe yet. Your cart remains intact while we verify."
            : "Payment has not been confirmed yet. Visiting this page did not cancel your order, and your cart items remain saved."
        }
        actions={
          <>
            {isSuccessProcessing ? (
              <>
                <Button
                  type="button"
                  disabled={isReconciling}
                  onClick={() => void handleReconcile(false)}
                  className="h-10 gap-1.5 px-6"
                >
                  <RefreshCw
                    className={`size-4 ${isReconciling ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {isReconciling ? "Checking..." : "Check Payment Status"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isReconciling}
                  onClick={() => void handleReconcile(true)}
                  className="h-10 gap-1.5 px-5"
                >
                  Resume Payment
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </>
            ) : (
              <Button
                type="button"
                disabled={isReconciling}
                onClick={() => void handleReconcile(true)}
                className="h-10 gap-1.5 px-6"
              >
                {isReconciling ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Checking Session...
                  </>
                ) : (
                  <>
                    Resume Payment
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            )}
            <Link
              href="/cart"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-6",
              })}
            >
              Back to My Cart
            </Link>
          </>
        }
      >
        <div className="mt-6 space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Payment status</span>
            <span className="font-medium text-foreground">
              Unpaid · Reserved
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Order reference</span>
            <span className="font-mono text-xs font-semibold text-secondary dark:text-primary">
              #{primaryOrderNumber}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Payable total</span>
            <span className="font-semibold text-foreground tabular-nums">
              {currency.format(totalMinor / 100)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C6EF65]/70 bg-[#EFF7DA]/70 p-3.5 text-xs text-foreground dark:border-border dark:bg-muted/50">
          <Clock
            className="mt-0.5 size-4 shrink-0 text-secondary dark:text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              {statusData.stripeCreationState === "RECOVERY_REQUIRED"
                ? "Checkout session needs verification"
                : "Check or resume your checkout session"}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Your reserved basket and delivery details remain active. Use
              Resume Payment to check your Stripe session and continue if it is
              still open.
            </p>
          </div>
        </div>

        {reconcileNotice && (
          <p className="mt-4 text-center text-xs text-destructive">
            {reconcileNotice}
          </p>
        )}
      </StatusCard>
    )
  }

  const isCodOrder = statusData.orders.every(
    (order) => order.paymentMethod === "COD"
  )
  const allCodCancelled =
    isCodOrder &&
    statusData.orders.every((order) => order.orderStatus === "CANCELLED")
  const allCodDelivered =
    isCodOrder &&
    statusData.orders.every((order) => order.orderStatus === "DELIVERED")
  const hasMixedCodStatuses =
    isCodOrder &&
    statusData.orders.length > 1 &&
    new Set(
      statusData.orders.map(
        (order) => `${order.orderStatus}:${order.paymentStatus}`
      )
    ).size > 1
  const isRefundState =
    statusData.orders.some(
      (order) =>
        order.paymentStatus === "REFUND_PENDING" ||
        order.paymentStatus === "REFUNDED" ||
        order.paymentStatus === "REFUND_FAILED"
    ) ||
    statusData.paymentStatus === "REFUND_PENDING" ||
    statusData.paymentStatus === "REFUNDED" ||
    statusData.paymentStatus === "REFUND_FAILED"
  const hasMixedRefundStatuses =
    isRefundState &&
    statusData.orders.length > 1 &&
    new Set(
      statusData.orders.map(
        (order) => `${order.orderStatus}:${order.paymentStatus}`
      )
    ).size > 1
  const isVerifiedFailedOrExpired =
    statusData.paymentStatus === "FAILED" ||
    statusData.stockState === "RESTORED" ||
    statusData.orderStatus === "CANCELLED"

  // 3. COD or Refund or Unknown server-verified states (never mislabeled as failed checkout).
  if (isCodOrder || isRefundState || !isVerifiedFailedOrExpired) {
    return (
      <StatusCard
        icon={<Clock className="size-6" aria-hidden="true" />}
        iconClassName="bg-primary/10 text-primary"
        badge={
          isCodOrder
            ? "Cash on Delivery"
            : hasMixedRefundStatuses
              ? "Order & Refund Update"
              : isRefundState
                ? `Refund · ${statusData.paymentStatus}`
                : `Order Status · ${statusData.paymentStatus}`
        }
        title={
          isCodOrder
            ? allCodCancelled
              ? statusData.orders.length > 1
                ? "Cash on Delivery orders cancelled"
                : "Cash on Delivery order cancelled"
              : allCodDelivered
                ? "Cash on Delivery order delivered"
                : hasMixedCodStatuses
                  ? "Cash on Delivery orders updated"
                  : "Cash on Delivery order recorded"
            : hasMixedRefundStatuses
              ? "Order and refund statuses updated"
              : isRefundState
                ? "Refund status update"
                : "Current order status"
        }
        description={
          isCodOrder
            ? allCodCancelled
              ? statusData.orders.length > 1
                ? "All Cash on Delivery orders in this checkout have been cancelled."
                : "This Cash on Delivery order has been cancelled."
              : allCodDelivered
                ? "This Cash on Delivery order has been delivered."
                : hasMixedCodStatuses
                  ? "This checkout includes multiple stores with different order and payment statuses."
                  : "This order uses Cash on Delivery. Pay in cash when your groceries arrive."
            : hasMixedRefundStatuses
              ? "This checkout includes multiple stores with updated order and refund statuses."
              : "The status below reflects the latest server-verified state of your checkout."
        }
        actions={
          <>
            <Link
              href="/dashboard/customer"
              className={buttonVariants({
                className: "h-10 w-full px-6 sm:w-auto",
              })}
            >
              Go to Dashboard
            </Link>
            <Link
              href="/shop"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 w-full px-6 sm:w-auto",
              })}
            >
              Continue Shopping
            </Link>
          </>
        }
      >
        <div className="mt-6 space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
          {(isCodOrder || hasMixedRefundStatuses) && statusData.orders.length > 1 ? (
            <div className="space-y-2 border-b border-border/60 pb-2">
              {statusData.orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {order.storeName} · #{order.orderNumber}
                  </span>
                  <span className="text-muted-foreground">
                    {order.orderStatus} · {order.paymentStatus}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Payment status</span>
                <span className="font-medium text-foreground">
                  {statusData.paymentStatus}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Order status</span>
                <span className="font-medium text-foreground">
                  {statusData.orderStatus}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Order reference</span>
                <span className="font-mono text-xs font-semibold text-foreground">
                  #{primaryOrderNumber}
                </span>
              </div>
            </>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total</span>
            <span className="font-semibold text-foreground tabular-nums">
              {currency.format(totalMinor / 100)}
            </span>
          </div>
        </div>
      </StatusCard>
    )
  }

  // 4. Explicitly verified FAILED / RESTORED / CANCELLED outcome.
  return (
    <StatusCard
      icon={<XCircle className="size-6" aria-hidden="true" />}
      iconClassName="bg-destructive/10 text-destructive"
      badge={
        statusData.paymentStatus === "FAILED"
          ? "Payment Failed"
          : statusData.paymentStatus === "CANCELLED"
            ? "Checkout Cancelled"
            : "Session Expired"
      }
      badgeClassName="bg-destructive/10 text-destructive"
      title={
        statusData.paymentStatus === "CANCELLED"
          ? "Checkout cancelled"
          : "Payment could not be completed"
      }
      description={
        statusData.paymentStatus === "CANCELLED"
          ? "This checkout was cancelled and any reserved stock has been released."
          : "This checkout did not complete and any reserved stock has been released."
      }
      actions={
        <>
          <Link
            href="/checkout"
            className={buttonVariants({ className: "h-10 gap-1.5 px-6" })}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry Payment
          </Link>
          <Link
            href="/cart"
            className={buttonVariants({
              variant: "outline",
              className: "h-10 px-6",
            })}
          >
            Back to My Cart
          </Link>
        </>
      }
    >
      <div className="mt-6 space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Payment status</span>
          <span className="font-medium text-destructive">
            {statusData.paymentStatus} · {statusData.stockState}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Order reference</span>
          <span className="font-mono text-xs font-semibold text-foreground">
            #{primaryOrderNumber}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Attempted total</span>
          <span className="font-semibold text-foreground tabular-nums">
            {currency.format(totalMinor / 100)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-[#E8F4E7]/70 p-3.5 text-xs text-foreground dark:bg-muted/50">
        <ShoppingBag
          className="mt-0.5 size-4 shrink-0 text-secondary dark:text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">Review your cart</p>
          <p className="mt-0.5 text-muted-foreground">
            Review your current cart before starting a new checkout.
          </p>
        </div>
      </div>
    </StatusCard>
  )
}
