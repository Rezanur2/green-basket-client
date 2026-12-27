"use client"

import { normalizePhoneDigits } from "@/lib/phone"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Check,
  ChevronRight,
  CreditCard,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useCart } from "@/features/cart/cart-context"
import { CheckoutConfirmation } from "@/features/checkout/checkout-confirmation"
import {
  clearPendingCheckout,
  clearPendingCheckoutIfMatches,
  isSafeStripeCheckoutUrl,
  isValidActiveCheckoutRef,
  isValidPaymentStatusData,
  readPendingCheckout,
  savePendingCheckout,
} from "@/features/checkout/checkout-storage"
import {
  CheckoutSummaryCard,
  DELIVERY_FEE_PER_STORE_MINOR,
} from "@/features/checkout/checkout-summary"
import { authClient } from "@/lib/auth-client"
import type { CartWarning } from "@/types/cart"
import type {
  ActiveCheckoutRef,
  CheckoutSummary,
  CreateOrderApiResponse,
  CreateOrderPayload,
  CreateOrderResponseData,
  DeliveryAddress,
  PaymentMethod,
  PaymentStatusApiResponse,
} from "@/types/order"

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

function validateDelivery(values: DeliveryAddress) {
  const nextErrors: Partial<Record<keyof DeliveryAddress, string>> = {}
  const name = values.name.trim()
  const phone = values.phone.trim()
  const address = values.address.trim()
  const phoneDigits = phone.replace(/\D/g, "")

  if (name.length < 2 || name.length > 100) {
    nextErrors.name = "Enter your full name (2-100 characters)."
  }

  if (
    !/^[+\d\s()-]+$/.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 20
  ) {
    nextErrors.phone = "Enter a valid phone number (7-20 digits)."
  }

  if (address.length < 5 || address.length > 300) {
    nextErrors.address = "Enter a complete delivery address (5-300 characters)."
  }

  return nextErrors
}

function CheckoutSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading checkout</span>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b">
              <Skeleton className="h-6 w-44" />
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <Skeleton className="h-6 w-36" />
            </CardHeader>
            <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="border-b">
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-11 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

interface RecoveryAlertProps {
  title: string
  message: string
  activeCheckoutRef: ActiveCheckoutRef | null
  pendingRetryPayload: CreateOrderPayload | null
  isResuming: boolean
  isSubmitting: boolean
  onResume: () => void
  onRetryOrder: () => void
  onReloadCart?: () => void
  returnToCartHref?: string
}

function RecoveryAlert({
  title,
  message,
  activeCheckoutRef,
  pendingRetryPayload,
  isResuming,
  isSubmitting,
  onResume,
  onRetryOrder,
  onReloadCart,
  returnToCartHref,
}: RecoveryAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="size-4" aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>{message}</p>
        <div className="flex flex-wrap gap-2">
          {activeCheckoutRef && (
            <Button
              type="button"
              size="sm"
              disabled={isResuming || isSubmitting}
              onClick={onResume}
            >
              {isResuming ? "Checking..." : "Resume / Verify Payment"}
            </Button>
          )}
          {pendingRetryPayload && (
            <Button
              type="button"
              variant={activeCheckoutRef ? "outline" : "default"}
              size="sm"
              disabled={isSubmitting || isResuming}
              onClick={onRetryOrder}
            >
              {isSubmitting ? "Checking..." : "Retry Order"}
            </Button>
          )}
          {activeCheckoutRef && (
            <Link
              href={`/cancel?checkoutId=${encodeURIComponent(activeCheckoutRef.checkoutId)}`}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
              })}
            >
              View Payment Status
            </Link>
          )}
          {onReloadCart && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReloadCart}
              className="gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Reload Cart
            </Button>
          )}
          {returnToCartHref && (
            <Link
              href={returnToCartHref}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
              })}
            >
              Return to My Cart
            </Link>
          )}
        </div>
      </AlertDescription>
    </Alert>
  )
}

export function CheckoutView({ basePath = "" }: { basePath?: string }) {
  const cartHref = `${basePath}/cart`
  const loginHref = `/login?next=${encodeURIComponent(basePath + "/checkout")}`
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const {
    cart,
    loadingCart,
    updatingProductId,
    removingProductId,
    isCartMutating,
    cartError,
    refreshCart,
    updateCartItem,
    removeCartItem,
  } = useCart()

  const user = session?.user
  const isCustomer = user?.role === "CUSTOMER"
  const accountKey = user?.id && isCustomer ? user.id : null

  const [prevAccountKey, setPrevAccountKey] = useState<string | null>(
    accountKey
  )
  const [name, setName] = useState(user?.name ?? "")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [touched, setTouched] = useState<
    Partial<Record<keyof DeliveryAddress, boolean>>
  >({})
  const [showErrors, setShowErrors] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResuming, setIsResuming] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [activeCheckoutError, setActiveCheckoutError] = useState<string | null>(
    null
  )
  const [activeCheckoutRef, setActiveCheckoutRef] =
    useState<ActiveCheckoutRef | null>(null)
  const [stockWarnings, setStockWarnings] = useState<CartWarning[]>([])
  const [totalChangeSummary, setTotalChangeSummary] =
    useState<CheckoutSummary | null>(null)
  const [pendingRetryPayload, setPendingRetryPayload] =
    useState<CreateOrderPayload | null>(null)
  const [placedCheckout, setPlacedCheckout] =
    useState<CreateOrderResponseData | null>(null)

  const accountKeyRef = useRef<string | null>(accountKey)
  const accountGenerationRef = useRef(0)
  const editedFieldsRef = useRef<Record<keyof DeliveryAddress, boolean>>({
    name: false,
    phone: false,
    address: false,
  })
  const submittingRef = useRef(false)
  const reconcilingRef = useRef(false)
  const revalidatedRef = useRef(false)

  if (accountKey !== prevAccountKey) {
    setPrevAccountKey(accountKey)
    setName(user?.name ?? "")
    setPhone("")
    setAddress("")
    setTouched({})
    setShowErrors(false)
    setPaymentMethod("COD")
    setIsSubmitting(false)
    setIsResuming(false)
    setSubmitError(null)
    setActiveCheckoutError(null)
    setActiveCheckoutRef(null)
    setStockWarnings([])
    setTotalChangeSummary(null)
    setPendingRetryPayload(null)
    setPlacedCheckout(null)
  }

  useEffect(() => {
    const accountChanged = accountKeyRef.current !== accountKey
    accountKeyRef.current = accountKey

    if (accountChanged) {
      accountGenerationRef.current += 1
      editedFieldsRef.current = { name: false, phone: false, address: false }
      submittingRef.current = false
      reconcilingRef.current = false
      revalidatedRef.current = false
    }

    if (!accountKey) return
    let ignore = false

    void Promise.resolve().then(() => {
      if (ignore) return
      const stored = readPendingCheckout(accountKey)
      if (!stored) return

      if (stored.payload) {
        editedFieldsRef.current = { name: true, phone: true, address: true }
        setPendingRetryPayload(stored.payload)
        setName(stored.payload.delivery.name)
        setPhone(stored.payload.delivery.phone)
        setAddress(stored.payload.delivery.address)
        setPaymentMethod(stored.payload.paymentMethod)
      }
      if (stored.activeCheckout) {
        setActiveCheckoutRef(stored.activeCheckout)
      }
    })

    return () => {
      ignore = true
    }
  }, [accountKey])

  useEffect(() => {
    if (isPending || !accountKey) return

    const requestAccountKey = accountKey
    const requestGeneration = accountGenerationRef.current
    const controller = new AbortController()

    async function prefillFromProfile() {
      try {
        const res = await fetch("/api/v1/users/me", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        })
        if (!res.ok) return

        const body = (await res.json()) as {
          success?: boolean
          data?: {
            id?: string
            name?: string | null
            phone?: string | null
            address?: string | null
          }
        }

        const profile = body.data
        if (!body.success || !profile) return
        if (controller.signal.aborted) return
        if (
          accountKeyRef.current !== requestAccountKey ||
          accountGenerationRef.current !== requestGeneration
        ) {
          return
        }
        if (profile.id !== requestAccountKey) return
        if (readPendingCheckout(requestAccountKey)?.payload) return

        const profileName =
          typeof profile.name === "string" ? profile.name.trim() : ""
        const profilePhone =
          typeof profile.phone === "string"
            ? normalizePhoneDigits(profile.phone.trim())
            : ""
        const profileAddress =
          typeof profile.address === "string" ? profile.address.trim() : ""

        if (!editedFieldsRef.current.name && profileName) {
          setName(profileName)
        }
        if (!editedFieldsRef.current.phone && profilePhone) {
          setPhone((prev) => (prev ? prev : profilePhone))
        }
        if (!editedFieldsRef.current.address && profileAddress) {
          setAddress((prev) => (prev ? prev : profileAddress))
        }
      } catch {
        // Profile prefill failure must not block manual checkout.
      }
    }

    void prefillFromProfile()

    return () => {
      controller.abort()
    }
  }, [isPending, accountKey])

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(loginHref)
    }
  }, [isPending, user, router, loginHref])

  useEffect(() => {
    if (isPending || !accountKey || revalidatedRef.current) return
    revalidatedRef.current = true
    void refreshCart()
  }, [isPending, accountKey, refreshCart])

  const deliveryValues: DeliveryAddress = {
    name,
    phone: normalizePhoneDigits(phone),
    address,
  }
  const fieldErrors = validateDelivery(deliveryValues)
  const hasFieldErrors = Object.keys(fieldErrors).length > 0

  const mergedWarningsMap = new Map<string, CartWarning>()
  for (const warning of cart?.warnings ?? []) {
    mergedWarningsMap.set(warning.productId, warning)
  }
  for (const warning of stockWarnings) {
    mergedWarningsMap.set(warning.productId, warning)
  }
  const mergedWarnings = Array.from(mergedWarningsMap.values())

  const storeCount = new Set(
    (cart?.items ?? [])
      .filter((item) => item.storeId)
      .map((item) => item.storeId)
  ).size
  const deliveryFeeMinor = storeCount * DELIVERY_FEE_PER_STORE_MINOR
  const totalMinor = (cart?.totalMinor ?? 0) + deliveryFeeMinor

  const hasStockOrAvailabilityIssues =
    mergedWarnings.length > 0 ||
    (cart?.items.some((item) => !item.isAvailable || item.qty > item.stock) ??
      false)

  const isCheckoutLocked =
    isSubmitting ||
    isResuming ||
    Boolean(pendingRetryPayload) ||
    Boolean(activeCheckoutRef) ||
    Boolean(activeCheckoutError)

  const submitDisabled =
    !cart ||
    cart.items.length === 0 ||
    hasFieldErrors ||
    hasStockOrAvailabilityIssues ||
    Boolean(totalChangeSummary) ||
    isCheckoutLocked ||
    loadingCart ||
    isCartMutating ||
    Boolean(cartError)

  const confirmTotalDisabled =
    !totalChangeSummary ||
    !cart ||
    cart.items.length === 0 ||
    hasFieldErrors ||
    hasStockOrAvailabilityIssues ||
    loadingCart ||
    isCartMutating ||
    Boolean(cartError) ||
    isCheckoutLocked ||
    totalChangeSummary.totalMinor !== totalMinor

  async function submitOrder(
    expectedTotal: number,
    retryPayload: CreateOrderPayload | null
  ) {
    if (submittingRef.current || reconcilingRef.current || !accountKey) return
    if (!retryPayload && (!cart || cart.items.length === 0)) return

    let payload: CreateOrderPayload

    if (retryPayload) {
      payload = retryPayload
    } else {
      const trimmedDelivery: DeliveryAddress = {
        name: name.trim(),
        phone: deliveryValues.phone.trim(),
        address: address.trim(),
      }

      const errors = validateDelivery(trimmedDelivery)
      if (Object.keys(errors).length > 0) {
        setShowErrors(true)
        return
      }

      payload = {
        delivery: trimmedDelivery,
        paymentMethod,
        expectedTotalMinor: expectedTotal,
        idempotencyKey: crypto.randomUUID(),
      }
    }

    const requestAccountKey = accountKey
    const requestGeneration = accountGenerationRef.current
    let redirectingToStripe = false

    setPendingRetryPayload(payload)
    savePendingCheckout(requestAccountKey, {
      payload,
      activeCheckout: activeCheckoutRef,
    })
    submittingRef.current = true
    setIsSubmitting(true)
    setSubmitError(null)
    setActiveCheckoutError(null)

    try {
      const response = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      })

      if (
        requestAccountKey !== accountKeyRef.current ||
        requestGeneration !== accountGenerationRef.current
      ) {
        return
      }

      const body = (await response
        .json()
        .catch(() => ({}))) as CreateOrderApiResponse

      if (
        requestAccountKey !== accountKeyRef.current ||
        requestGeneration !== accountGenerationRef.current
      ) {
        return
      }

      if (response.status === 401) {
        router.replace(loginHref)
        return
      }

      if (response.status === 409) {
        setPendingRetryPayload(null)

        if (body.code === "TOTAL_CHANGED" && body.summary) {
          clearPendingCheckout(requestAccountKey)
          setTotalChangeSummary(body.summary)
          setStockWarnings([])
          toast.warning(
            "Your cart total changed. Please confirm the new total."
          )
          void refreshCart()
          return
        }

        if (body.code === "INSUFFICIENT_STOCK") {
          clearPendingCheckout(requestAccountKey)
          setStockWarnings(Array.isArray(body.warnings) ? body.warnings : [])
          setTotalChangeSummary(null)
          toast.error(
            body.message || "Some items do not have enough stock available."
          )
          void refreshCart()
          return
        }

        if (
          body.code === "ACTIVE_CHECKOUT_EXISTS" ||
          body.code === "STRIPE_SESSION_EXPIRED"
        ) {
          const recoveryRef = isValidActiveCheckoutRef(body.activeCheckout)
            ? body.activeCheckout
            : null
          if (recoveryRef) {
            setActiveCheckoutRef(recoveryRef)
            savePendingCheckout(requestAccountKey, {
              payload: null,
              activeCheckout: recoveryRef,
            })
          } else {
            clearPendingCheckout(requestAccountKey)
          }
          setActiveCheckoutError(
            body.message ||
              "You already have an active unpaid checkout. Please resume or verify it before placing a new order."
          )
          return
        }

        clearPendingCheckout(requestAccountKey)
        setSubmitError(
          body.message ||
            "Unable to complete checkout. Please review your cart."
        )
        void refreshCart()
        return
      }

      if (response.status >= 500) {
        const recoveryRef = isValidActiveCheckoutRef(body.activeCheckout)
          ? body.activeCheckout
          : activeCheckoutRef
        if (recoveryRef) {
          setActiveCheckoutRef(recoveryRef)
          savePendingCheckout(requestAccountKey, {
            payload,
            activeCheckout: recoveryRef,
          })
        }
        setSubmitError(
          body.message ||
            "We could not confirm your order. Use Retry Order to safely resubmit with the same reference."
        )
        return
      }

      if (!response.ok) {
        setPendingRetryPayload(null)
        clearPendingCheckout(requestAccountKey)
        setSubmitError(body.message || "Unable to place your order.")
        return
      }

      const validOrderData =
        body.data &&
        typeof body.data.checkoutId === "string" &&
        Array.isArray(body.data.orders) &&
        body.data.orders.length > 0
          ? body.data
          : null

      if (!validOrderData) {
        setSubmitError(
          "We received an incomplete confirmation response. Use Retry Order to verify safely."
        )
        return
      }

      if (payload.paymentMethod === "STRIPE") {
        const firstOrder = validOrderData.orders[0]
        const orderRef: ActiveCheckoutRef = {
          checkoutId: validOrderData.checkoutId,
          orderId: firstOrder.id,
        }

        const alreadyPaid = validOrderData.orders.every(
          (order) =>
            order.paymentStatus === "PAID" && order.stockState === "FINALIZED"
        )

        if (alreadyPaid) {
          setPendingRetryPayload(null)
          setActiveCheckoutRef(null)
          clearPendingCheckoutIfMatches(
            requestAccountKey,
            validOrderData.checkoutId
          )
          await refreshCart()
          router.push(
            `/success?checkoutId=${encodeURIComponent(validOrderData.checkoutId)}`
          )
          return
        }

        if (isSafeStripeCheckoutUrl(validOrderData.checkoutUrl)) {
          redirectingToStripe = true
          savePendingCheckout(requestAccountKey, {
            payload,
            activeCheckout: orderRef,
          })
          window.location.assign(validOrderData.checkoutUrl)
          return
        }

        setActiveCheckoutRef(orderRef)
        savePendingCheckout(requestAccountKey, {
          payload,
          activeCheckout: orderRef,
        })
        setSubmitError(
          "Stripe Checkout link was not returned. Use Reconcile Payment or Retry Order to recover safely."
        )
        return
      }

      setPendingRetryPayload(null)
      setActiveCheckoutRef(null)
      clearPendingCheckout(requestAccountKey)
      setTotalChangeSummary(null)
      setStockWarnings([])
      setPlacedCheckout(validOrderData)
      toast.success("Order placed successfully!")
      await refreshCart()
    } catch {
      if (
        requestAccountKey === accountKeyRef.current &&
        requestGeneration === accountGenerationRef.current
      ) {
        setSubmitError(
          "Connection interrupted while placing your order. Use Retry Order to safely resubmit."
        )
      }
    } finally {
      if (
        !redirectingToStripe &&
        requestAccountKey === accountKeyRef.current &&
        requestGeneration === accountGenerationRef.current
      ) {
        submittingRef.current = false
        setIsSubmitting(false)
      }
    }
  }

  async function handleResumeActiveCheckout() {
    if (
      !activeCheckoutRef ||
      !accountKey ||
      reconcilingRef.current ||
      submittingRef.current
    ) {
      return
    }

    const requestAccountKey = accountKey
    const requestGeneration = accountGenerationRef.current
    const targetCheckoutId = activeCheckoutRef.checkoutId
    reconcilingRef.current = true
    setIsResuming(true)
    setSubmitError(null)

    try {
      const response = await fetch(
        `/api/v1/orders/${encodeURIComponent(activeCheckoutRef.orderId)}/reconcile`,
        {
          method: "POST",
          credentials: "include",
        }
      )

      if (
        requestAccountKey !== accountKeyRef.current ||
        requestGeneration !== accountGenerationRef.current
      ) {
        return
      }

      if (response.status === 401) {
        router.replace(loginHref)
        return
      }

      const body = (await response
        .json()
        .catch(() => ({}))) as PaymentStatusApiResponse

      const validData = isValidPaymentStatusData(body.data) ? body.data : null

      if (!response.ok || !validData) {
        setSubmitError(
          body.message || "Unable to verify your active checkout right now."
        )
        return
      }

      if (
        validData.paymentStatus === "PAID" &&
        validData.stockState === "FINALIZED"
      ) {
        setPendingRetryPayload(null)
        setActiveCheckoutRef(null)
        setActiveCheckoutError(null)
        clearPendingCheckoutIfMatches(requestAccountKey, targetCheckoutId)
        await refreshCart()
        router.push(
          `/success?checkoutId=${encodeURIComponent(validData.checkoutId)}`
        )
        return
      }

      if (isSafeStripeCheckoutUrl(validData.checkoutUrl)) {
        window.location.assign(validData.checkoutUrl)
        return
      }

      if (
        validData.stockState === "RESTORED" ||
        validData.orderStatus === "CANCELLED"
      ) {
        setPendingRetryPayload(null)
        setActiveCheckoutRef(null)
        setActiveCheckoutError(null)
        clearPendingCheckoutIfMatches(requestAccountKey, targetCheckoutId)
        toast.info(
          "Your previous unpaid checkout expired. Your cart is ready for a new order."
        )
        await refreshCart()
        return
      }

      if (validData.recoveryRequired) {
        setSubmitError(
          "Your previous checkout still requires recovery. Wait a moment and try reconciling again."
        )
        return
      }

      setSubmitError(
        "Unable to resume Stripe Checkout right now. Please try again."
      )
    } catch {
      if (
        requestAccountKey === accountKeyRef.current &&
        requestGeneration === accountGenerationRef.current
      ) {
        setSubmitError(
          "Connection interrupted while verifying your active checkout."
        )
      }
    } finally {
      if (
        requestAccountKey === accountKeyRef.current &&
        requestGeneration === accountGenerationRef.current
      ) {
        reconcilingRef.current = false
        setIsResuming(false)
      }
    }
  }

  function handlePlaceOrder() {
    setShowErrors(true)
    if (submitDisabled) return
    void submitOrder(totalMinor, null)
  }

  function handleRetryPendingOrder() {
    if (!pendingRetryPayload || isSubmitting) return
    void submitOrder(
      pendingRetryPayload.expectedTotalMinor,
      pendingRetryPayload
    )
  }

  function handleConfirmNewTotal() {
    if (confirmTotalDisabled || !totalChangeSummary) return
    const nextExpectedTotal = totalChangeSummary.totalMinor
    setTotalChangeSummary(null)
    void submitOrder(nextExpectedTotal, null)
  }

  async function handleUpdateItemQty(productId: string, qty: number) {
    if (isCheckoutLocked) return
    setTotalChangeSummary(null)
    setStockWarnings((prev) =>
      prev.filter((warning) => warning.productId !== productId)
    )
    await updateCartItem(productId, qty)
  }

  async function handleRemoveCartItem(productId: string) {
    if (isCheckoutLocked) return
    setTotalChangeSummary(null)
    setStockWarnings((prev) =>
      prev.filter((warning) => warning.productId !== productId)
    )
    await removeCartItem(productId)
  }

  return (
    <div className="bg-background">
      <div
        className={
          basePath
            ? "rounded-2xl border border-primary/15 bg-sidebar-accent/70 text-secondary dark:text-foreground"
            : "border-b border-border bg-sidebar-accent text-foreground dark:bg-muted/40"
        }
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
            >
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
              <Link href={cartHref} className="hover:text-foreground">
                My Cart
              </Link>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="font-medium text-foreground">Checkout</span>
            </nav>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Checkout
            </h1>
          </div>

          {!isPending && isCustomer && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium">
              <span className="flex items-center gap-1 text-secondary dark:text-primary">
                <Check className="size-3.5" aria-hidden="true" />
                Cart
              </span>
              <span className="text-muted-foreground">→</span>
              <span
                className={
                  placedCheckout
                    ? "flex items-center gap-1 text-secondary dark:text-primary"
                    : "font-semibold text-foreground"
                }
              >
                {placedCheckout && (
                  <Check className="size-3.5" aria-hidden="true" />
                )}
                Checkout
              </span>
              <span className="text-muted-foreground">→</span>
              <span
                className={
                  placedCheckout
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground"
                }
              >
                Confirmation
              </span>
            </div>
          )}
        </div>
      </div>

      {placedCheckout ? (
        <CheckoutConfirmation checkout={placedCheckout} />
      ) : isPending ||
        !user ||
        (isCustomer && loadingCart && !cart && !cartError) ? (
        <CheckoutSkeleton />
      ) : !isCustomer ? (
        <div className="mx-auto w-full max-w-xl px-4 py-14 text-center sm:px-6">
          <Card className="p-6 sm:p-8">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
              <ShieldAlert className="size-7" aria-hidden="true" />
            </div>

            <h2 className="mt-4 text-xl font-semibold text-foreground">
              Customer access only
            </h2>

            <p className="mt-1.5 text-sm text-muted-foreground">
              Only customer accounts can place grocery orders.
            </p>

            <Link
              href="/shop"
              className={buttonVariants({
                className: "mt-6 h-10 border border-transparent px-6",
              })}
            >
              Back to Shop
            </Link>
          </Card>
        </div>
      ) : (pendingRetryPayload || activeCheckoutRef || activeCheckoutError) &&
        (!cart || cart.items.length === 0 || Boolean(cartError)) ? (
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <RecoveryAlert
            title={
              activeCheckoutRef || activeCheckoutError
                ? "Active checkout requires attention"
                : "Confirm your order status"
            }
            message={
              submitError ||
              activeCheckoutError ||
              "Your previous checkout attempt could not be confirmed. Use the actions below to resume or verify it safely without creating a duplicate order."
            }
            activeCheckoutRef={activeCheckoutRef}
            pendingRetryPayload={pendingRetryPayload}
            isResuming={isResuming}
            isSubmitting={isSubmitting}
            onResume={() => void handleResumeActiveCheckout()}
            onRetryOrder={handleRetryPendingOrder}
            onReloadCart={cartError ? () => void refreshCart() : undefined}
          />
        </div>
      ) : cartError && !cart ? (
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertTitle>Unable to load your cart</AlertTitle>
            <AlertDescription className="mt-2 space-y-3">
              <p>{cartError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refreshCart()}
                className="gap-1.5"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Card className="text-center">
            <CardContent className="space-y-4 py-12">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
                <ShoppingBag className="size-7" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-foreground">
                  Your cart is empty
                </h2>
                <p className="text-sm text-muted-foreground">
                  Add fresh groceries to your cart before checking out.
                </p>
              </div>
              <Link href="/shop" className={buttonVariants({ size: "lg" })}>
                Browse Shop
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
            <div className="space-y-6">
              {(activeCheckoutError || activeCheckoutRef) && (
                <RecoveryAlert
                  title="Active checkout in progress"
                  message={
                    submitError ||
                    activeCheckoutError ||
                    "You already have an unpaid Stripe checkout in progress. Resume or verify it before starting a new order."
                  }
                  activeCheckoutRef={activeCheckoutRef}
                  pendingRetryPayload={pendingRetryPayload}
                  isResuming={isResuming}
                  isSubmitting={isSubmitting}
                  onResume={() => void handleResumeActiveCheckout()}
                  onRetryOrder={handleRetryPendingOrder}
                  returnToCartHref={cartHref}
                />
              )}

              {totalChangeSummary && (
                <Alert className="border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertTitle>Cart total updated</AlertTitle>
                  <AlertDescription className="mt-1 space-y-3">
                    <p>
                      Product prices or discounts changed before your order was
                      placed. New total:{" "}
                      <span className="font-semibold tabular-nums">
                        {currency.format(totalChangeSummary.totalMinor / 100)}
                      </span>{" "}
                      (includes{" "}
                      {currency.format(
                        totalChangeSummary.deliveryFeeMinor / 100
                      )}{" "}
                      delivery fee).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={confirmTotalDisabled}
                        onClick={handleConfirmNewTotal}
                      >
                        Confirm New Total & Place Order
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setTotalChangeSummary(null)}
                      >
                        Review Cart
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {!(activeCheckoutError || activeCheckoutRef) &&
                (submitError || (pendingRetryPayload && !isSubmitting)) && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertTitle>
                    {submitError
                      ? "Order submission failed"
                      : "Previous order requires verification"}
                  </AlertTitle>
                  <AlertDescription className="mt-1 space-y-2">
                    <p>
                      {submitError ||
                        "Your previous order attempt requires verification. Use Retry Order to safely check or complete it with the same reference."}
                    </p>
                    {pendingRetryPayload && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting || isResuming}
                        onClick={handleRetryPendingOrder}
                      >
                        {isSubmitting ? "Retrying..." : "Retry Order"}
                      </Button>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <Card>
                <CardHeader className="border-b">
                  <CardTitle className="text-lg font-semibold">
                    Delivery information
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4 pt-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="checkout-name"
                        className="text-sm font-medium text-foreground"
                      >
                        Customer name
                      </label>
                      <Input
                        id="checkout-name"
                        name="name"
                        autoComplete="name"
                        disabled={isCheckoutLocked}
                        value={name}
                        onChange={(event) => {
                          editedFieldsRef.current.name = true
                          setName(event.target.value)
                        }}
                        onBlur={() =>
                          setTouched((prev) => ({ ...prev, name: true }))
                        }
                        placeholder="Your full name"
                        aria-invalid={
                          (showErrors || Boolean(touched.name)) &&
                          Boolean(fieldErrors.name)
                        }
                        aria-describedby="checkout-name-error"
                      />
                      {(showErrors || touched.name) && fieldErrors.name && (
                        <p
                          id="checkout-name-error"
                          className="text-xs text-destructive"
                        >
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="checkout-phone"
                        className="text-sm font-medium text-foreground"
                      >
                        Contact number
                      </label>
                      <Input
                        id="checkout-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        disabled={isCheckoutLocked}
                        value={phone}
                        onChange={(event) => {
                          editedFieldsRef.current.phone = true
                          setPhone(event.target.value)
                        }}
                        onBlur={() =>
                          setTouched((prev) => ({ ...prev, phone: true }))
                        }
                        placeholder="e.g. 01712345678"
                        aria-invalid={
                          (showErrors || Boolean(touched.phone)) &&
                          Boolean(fieldErrors.phone)
                        }
                        aria-describedby="checkout-phone-error"
                      />
                      {(showErrors || touched.phone) && fieldErrors.phone && (
                        <p
                          id="checkout-phone-error"
                          className="text-xs text-destructive"
                        >
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-address"
                      className="text-sm font-medium text-foreground"
                    >
                      Delivery address
                    </label>
                    <Textarea
                      id="checkout-address"
                      name="address"
                      autoComplete="street-address"
                      rows={3}
                      disabled={isCheckoutLocked}
                      value={address}
                      onChange={(event) => {
                        editedFieldsRef.current.address = true
                        setAddress(event.target.value)
                      }}
                      onBlur={() =>
                        setTouched((prev) => ({ ...prev, address: true }))
                      }
                      placeholder="House, road, area, and landmark notes"
                      aria-invalid={
                        (showErrors || Boolean(touched.address)) &&
                        Boolean(fieldErrors.address)
                      }
                      aria-describedby="checkout-address-error"
                    />
                    {(showErrors || touched.address) && fieldErrors.address && (
                      <p
                        id="checkout-address-error"
                        className="text-xs text-destructive"
                      >
                        {fieldErrors.address}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b">
                  <CardTitle className="text-lg font-semibold">
                    Payment method
                  </CardTitle>
                </CardHeader>

                <CardContent className="grid gap-3 pt-5 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: "COD" as const,
                        label: "Cash on Delivery",
                        description:
                          "Pay in cash when your groceries arrive at the door.",
                        icon: Banknote,
                      },
                      {
                        value: "STRIPE" as const,
                        label: "Stripe (Card)",
                        description:
                          "Pay securely online via Stripe hosted Checkout (BDT).",
                        icon: CreditCard,
                      },
                    ] as const
                  ).map((option) => {
                    const selected = paymentMethod === option.value
                    const Icon = option.icon
                    return (
                      <button
                        key={option.value}
                        type="button"
                        disabled={isCheckoutLocked}
                        aria-pressed={selected}
                        onClick={() => setPaymentMethod(option.value)}
                        className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-primary/50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 ${
                            selected
                              ? "border-primary"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {selected && (
                            <span className="size-2 rounded-full bg-primary" />
                          )}
                        </span>
                        <div className="space-y-1">
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                            <Icon
                              className="size-4 text-primary"
                              aria-hidden="true"
                            />
                            {option.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {option.description}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </CardContent>
              </Card>

              <div>
                <Link
                  href={cartHref}
                  className={buttonVariants({
                    variant: "ghost",
                    size: "sm",
                    className: "gap-1.5 px-0 text-primary hover:bg-transparent",
                  })}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back to My Cart
                </Link>
              </div>
            </div>

            <CheckoutSummaryCard
              cart={cart}
              warnings={mergedWarnings}
              totalMinor={totalMinor}
              deliveryFeeMinor={deliveryFeeMinor}
              storeCount={storeCount}
              submitDisabled={submitDisabled}
              isSubmitting={isSubmitting}
              isCheckoutLocked={isCheckoutLocked}
              updatingProductId={updatingProductId}
              removingProductId={removingProductId}
              isCartMutating={isCartMutating}
              onUpdateQty={handleUpdateItemQty}
              onRemoveItem={handleRemoveCartItem}
              onSubmit={handlePlaceOrder}
            />
          </div>
        </div>
      )}
    </div>
  )
}
