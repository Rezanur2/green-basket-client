import type {
  ActiveCheckoutRef,
  CreateOrderPayload,
  PaymentStatusData,
} from "@/types/order"

const PENDING_CHECKOUT_PREFIX = "greenbasket_pending_checkout_"

export interface StoredPendingCheckout {
  payload?: CreateOrderPayload | null
  activeCheckout?: ActiveCheckoutRef | null
  savedAt: number
}

export function isSafeStripeCheckoutUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false
  try {
    const parsed = new URL(value)
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "checkout.stripe.com"
    )
  } catch {
    return false
  }
}

export function isValidActiveCheckoutRef(
  value: unknown,
): value is ActiveCheckoutRef {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<ActiveCheckoutRef>
  return (
    typeof candidate.checkoutId === "string" &&
    candidate.checkoutId.trim().length > 0 &&
    typeof candidate.orderId === "string" &&
    candidate.orderId.trim().length > 0
  )
}

export function savePendingCheckout(
  accountKey: string,
  data: {
    payload?: CreateOrderPayload | null
    activeCheckout?: ActiveCheckoutRef | null
  },
) {
  try {
    const record: StoredPendingCheckout = {
      payload: data.payload ?? null,
      activeCheckout: data.activeCheckout ?? null,
      savedAt: Date.now(),
    }
    window.sessionStorage.setItem(
      `${PENDING_CHECKOUT_PREFIX}${accountKey}`,
      JSON.stringify(record),
    )
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function readPendingCheckout(
  accountKey: string,
): StoredPendingCheckout | null {
  try {
    const raw = window.sessionStorage.getItem(
      `${PENDING_CHECKOUT_PREFIX}${accountKey}`,
    )
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredPendingCheckout> | null
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.savedAt !== "number" ||
      !Number.isFinite(parsed.savedAt)
    ) {
      clearPendingCheckout(accountKey)
      return null
    }

    const validPayload =
      parsed.payload &&
      typeof parsed.payload === "object" &&
      typeof parsed.payload.idempotencyKey === "string" &&
      parsed.payload.idempotencyKey.trim().length > 0 &&
      (parsed.payload.paymentMethod === "COD" ||
        parsed.payload.paymentMethod === "STRIPE") &&
      typeof parsed.payload.expectedTotalMinor === "number" &&
      parsed.payload.delivery &&
      typeof parsed.payload.delivery.name === "string" &&
      typeof parsed.payload.delivery.phone === "string" &&
      typeof parsed.payload.delivery.address === "string"
        ? parsed.payload
        : null

    const validActiveCheckout = isValidActiveCheckoutRef(parsed.activeCheckout)
      ? parsed.activeCheckout
      : null

    if (!validPayload && !validActiveCheckout) {
      clearPendingCheckout(accountKey)
      return null
    }

    return {
      payload: validPayload,
      activeCheckout: validActiveCheckout,
      savedAt: parsed.savedAt,
    }
  } catch {
    clearPendingCheckout(accountKey)
    return null
  }
}

export function isValidPaymentStatusData(
  value: unknown,
): value is PaymentStatusData {
  if (!value || typeof value !== "object") return false
  const data = value as Partial<PaymentStatusData>
  return (
    typeof data.checkoutId === "string" &&
    data.checkoutId.trim().length > 0 &&
    Array.isArray(data.orders) &&
    data.orders.length > 0 &&
    data.orders.every(
      (order) =>
        order &&
        typeof order === "object" &&
        typeof order.id === "string" &&
        typeof order.totalMinor === "number" &&
        Array.isArray(order.items),
    ) &&
    typeof data.orderStatus === "string" &&
    typeof data.paymentStatus === "string" &&
    typeof data.stockState === "string"
  )
}

export function clearPendingCheckout(accountKey: string) {
  try {
    window.sessionStorage.removeItem(`${PENDING_CHECKOUT_PREFIX}${accountKey}`)
  } catch {
    // Ignore storage errors.
  }
}

export function clearPendingCheckoutIfMatches(
  accountKey: string,
  checkoutId: string,
) {
  const stored = readPendingCheckout(accountKey)
  if (!stored) return
  if (stored.activeCheckout?.checkoutId === checkoutId) {
    clearPendingCheckout(accountKey)
  }
}
