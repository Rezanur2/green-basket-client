"use client"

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
  CheckoutSummaryCard,
  DELIVERY_FEE_PER_STORE_MINOR,
} from "@/features/checkout/checkout-summary"
import { authClient } from "@/lib/auth-client"
import type { CartWarning } from "@/types/cart"
import type {
  CheckoutSummary,
  CreateOrderApiResponse,
  CreateOrderPayload,
  CreateOrderResponseData,
  DeliveryAddress,
  PaymentMethod,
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

export function CheckoutView() {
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
  const [paymentMethod] = useState<PaymentMethod>("COD")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [activeCheckoutError, setActiveCheckoutError] = useState<string | null>(
    null
  )
  const [stockWarnings, setStockWarnings] = useState<CartWarning[]>([])
  const [totalChangeSummary, setTotalChangeSummary] =
    useState<CheckoutSummary | null>(null)
  const [pendingRetryPayload, setPendingRetryPayload] =
    useState<CreateOrderPayload | null>(null)
  const [placedCheckout, setPlacedCheckout] =
    useState<CreateOrderResponseData | null>(null)

  const accountKeyRef = useRef<string | null>(accountKey)
  const accountGenerationRef = useRef(0)
  const submittingRef = useRef(false)
  const revalidatedRef = useRef(false)

  if (accountKey !== prevAccountKey) {
    setPrevAccountKey(accountKey)
    setName(user?.name ?? "")
    setPhone("")
    setAddress("")
    setTouched({})
    setShowErrors(false)
    setIsSubmitting(false)
    setSubmitError(null)
    setActiveCheckoutError(null)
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
      submittingRef.current = false
      revalidatedRef.current = false
    }
  }, [accountKey])

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?next=${encodeURIComponent("/checkout")}`)
    }
  }, [isPending, user, router])

  useEffect(() => {
    if (isPending || !accountKey || revalidatedRef.current) return
    revalidatedRef.current = true
    void refreshCart()
  }, [isPending, accountKey, refreshCart])

  const deliveryValues: DeliveryAddress = { name, phone, address }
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

  const isCheckoutLocked = isSubmitting || Boolean(pendingRetryPayload)

  const submitDisabled =
    !cart ||
    cart.items.length === 0 ||
    hasFieldErrors ||
    hasStockOrAvailabilityIssues ||
    Boolean(totalChangeSummary) ||
    Boolean(pendingRetryPayload) ||
    loadingCart ||
    isCartMutating ||
    Boolean(cartError) ||
    isSubmitting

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
    if (submittingRef.current || !accountKey) return
    if (!retryPayload && (!cart || cart.items.length === 0)) return

    let payload: CreateOrderPayload

    if (retryPayload) {
      payload = retryPayload
    } else {
      const trimmedDelivery: DeliveryAddress = {
        name: name.trim(),
        phone: phone.trim(),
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

    setPendingRetryPayload(payload)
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
        setPendingRetryPayload(null)
        router.replace(`/login?next=${encodeURIComponent("/checkout")}`)
        return
      }

      if (response.status === 409) {
        setPendingRetryPayload(null)

        if (body.code === "TOTAL_CHANGED" && body.summary) {
          setTotalChangeSummary(body.summary)
          setStockWarnings([])
          toast.warning(
            "Your cart total changed. Please confirm the new total."
          )
          void refreshCart()
          return
        }

        if (body.code === "INSUFFICIENT_STOCK") {
          setStockWarnings(Array.isArray(body.warnings) ? body.warnings : [])
          setTotalChangeSummary(null)
          toast.error(
            body.message || "Some items do not have enough stock available."
          )
          void refreshCart()
          return
        }

        if (body.code === "ACTIVE_CHECKOUT_EXISTS") {
          setActiveCheckoutError(
            body.message ||
              "You already have an active unpaid checkout. Please complete or cancel it before placing a new order."
          )
          return
        }

        setSubmitError(
          body.message ||
            "Unable to complete checkout. Please review your cart."
        )
        void refreshCart()
        return
      }

      if (response.status >= 500) {
        setSubmitError(
          body.message ||
            "We could not confirm your order. Use Retry Order to safely resubmit with the same reference."
        )
        return
      }

      if (!response.ok) {
        setPendingRetryPayload(null)
        setSubmitError(body.message || "Unable to place your order.")
        return
      }

      const validOrderData =
        body.data &&
        typeof body.data.checkoutId === "string" &&
        Array.isArray(body.data.orders)
          ? body.data
          : null

      if (!validOrderData) {
        setSubmitError(
          "We received an incomplete confirmation response. Use Retry Order to verify safely."
        )
        return
      }

      setPendingRetryPayload(null)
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
        requestAccountKey === accountKeyRef.current &&
        requestGeneration === accountGenerationRef.current
      ) {
        submittingRef.current = false
        setIsSubmitting(false)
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
      <div className="border-b border-border bg-[#E8F4E7] dark:bg-muted/40">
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
              <Link href="/cart" className="hover:text-foreground">
                My Cart
              </Link>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="font-medium text-foreground">Checkout</span>
            </nav>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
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
      ) : pendingRetryPayload && (!cart || cart.items.length === 0) ? (
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertTitle>Confirm your order status</AlertTitle>
            <AlertDescription className="mt-2 space-y-3">
              <p>
                {submitError ||
                  "Your previous order attempt could not be confirmed. Retry with the same reference to check or complete it safely."}
              </p>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={handleRetryPendingOrder}
              >
                {isSubmitting ? "Checking..." : "Retry Order"}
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
              {activeCheckoutError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertTitle>Active checkout in progress</AlertTitle>
                  <AlertDescription className="mt-1 space-y-2">
                    <p>{activeCheckoutError}</p>
                    <Link
                      href="/cart"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Return to Cart
                    </Link>
                  </AlertDescription>
                </Alert>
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

              {submitError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertTitle>Order submission failed</AlertTitle>
                  <AlertDescription className="mt-1 space-y-2">
                    <p>{submitError}</p>
                    {pendingRetryPayload && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting}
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
                        onChange={(event) => setName(event.target.value)}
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
                        onChange={(event) => setPhone(event.target.value)}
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
                      onChange={(event) => setAddress(event.target.value)}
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
                  <div className="flex items-start gap-3 rounded-xl border-2 border-primary bg-primary/5 p-4">
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 border-primary">
                      <span className="size-2 rounded-full bg-primary" />
                    </span>
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <Banknote
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        Cash on Delivery
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Pay in cash when your groceries arrive at the door.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-left opacity-60"
                  >
                    <span className="mt-0.5 size-4 shrink-0 rounded-full border border-muted-foreground/40" />
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <CreditCard className="size-4" aria-hidden="true" />
                        Stripe
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Online card payments will be enabled in the next update.
                      </p>
                    </div>
                  </button>
                </CardContent>
              </Card>

              <div>
                <Link
                  href="/cart"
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
