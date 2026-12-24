"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"
import { authClient } from "@/lib/auth-client"

export interface CartItem {
  productId: string
  name: string
  imageUrl: string
  unit: string
  storeId: string
  storeName: string
  priceMinor: number
  discountPriceMinor: number | null
  effectivePriceMinor: number
  qty: number
  stock: number
  lineTotalMinor: number
  lineDiscountMinor: number
  isAvailable: boolean
}

export interface CartWarning {
  productId: string
  code: "UNAVAILABLE" | "INSUFFICIENT_STOCK"
  message: string
  availableStock: number
}

export interface CartData {
  id: string | null
  items: CartItem[]
  totalQty: number
  subtotalMinor: number
  discountMinor: number
  totalMinor: number
  warnings: CartWarning[]
  updatedAt: string | null
}

interface CartContextValue {
  cart: CartData | null
  totalQty: number
  loadingCart: boolean
  addingProductId: string | null
  updatingProductId: string | null
  removingProductId: string | null
  isCartMutating: boolean
  cartError: string | null
  refreshCart: () => Promise<void>
  addToCart: (
    productId: string,
    qty: number,
    productName?: string,
  ) => Promise<void>
  updateCartItem: (productId: string, qty: number) => Promise<void>
  removeCartItem: (productId: string) => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)
const PENDING_CART_INTENT_KEY = "greenbasket_pending_cart_intent"
const PENDING_CART_INTENT_TTL_MS = 15 * 60 * 1000

interface PendingCartIntent {
  productId: string
  qty: number
  productName?: string
  returnUrl: string
  createdAt: number
}

function getSafeInternalPath(rawPath: string | null | undefined) {
  if (
    !rawPath ||
    !rawPath.startsWith("/") ||
    rawPath.startsWith("//") ||
    rawPath.startsWith("/\\")
  ) {
    return null
  }

  try {
    const parsed = new URL(rawPath, window.location.origin)

    if (
      parsed.origin !== window.location.origin ||
      parsed.pathname.startsWith("//")
    ) {
      return null
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}

function getComparablePath(pathWithSearch: string) {
  try {
    const parsed = new URL(pathWithSearch, window.location.origin)
    parsed.searchParams.delete("auth")
    parsed.searchParams.delete("roleRedirect")
    const search = parsed.searchParams.toString()
    return `${parsed.pathname}${search ? `?${search}` : ""}`
  } catch {
    return pathWithSearch
  }
}

function clearPendingCartIntent() {
  try {
    window.sessionStorage.removeItem(PENDING_CART_INTENT_KEY)
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function savePendingCartIntent(intent: {
  productId: string
  qty: number
  productName?: string
  returnUrl: string
}) {
  const safeReturnUrl = getSafeInternalPath(intent.returnUrl)
  if (
    !intent.productId.trim() ||
    !Number.isInteger(intent.qty) ||
    intent.qty < 1 ||
    !safeReturnUrl
  ) {
    return
  }

  const payload: PendingCartIntent = {
    productId: intent.productId.trim(),
    qty: intent.qty,
    productName: intent.productName?.trim() || undefined,
    returnUrl: safeReturnUrl,
    createdAt: Date.now(),
  }

  try {
    window.sessionStorage.setItem(
      PENDING_CART_INTENT_KEY,
      JSON.stringify(payload),
    )
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function readValidPendingCartIntent(): PendingCartIntent | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_CART_INTENT_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as Partial<PendingCartIntent> | null
    if (!parsed || typeof parsed !== "object") {
      clearPendingCartIntent()
      return null
    }

    const productId =
      typeof parsed.productId === "string" ? parsed.productId.trim() : ""
    const qty = parsed.qty
    const safeReturnUrl = getSafeInternalPath(parsed.returnUrl)
    const createdAt = parsed.createdAt
    const productName =
      typeof parsed.productName === "string"
        ? parsed.productName.trim() || undefined
        : undefined

    const isValid =
      Boolean(productId) &&
      typeof qty === "number" &&
      Number.isInteger(qty) &&
      qty > 0 &&
      Boolean(safeReturnUrl) &&
      typeof createdAt === "number" &&
      Number.isFinite(createdAt) &&
      Date.now() - createdAt <= PENDING_CART_INTENT_TTL_MS &&
      createdAt <= Date.now() + 5000

    if (!isValid || !safeReturnUrl) {
      clearPendingCartIntent()
      return null
    }

    return {
      productId,
      qty,
      productName,
      returnUrl: safeReturnUrl,
      createdAt,
    }
  } catch {
    clearPendingCartIntent()
    return null
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, isPending } = authClient.useSession()

  const userId = session?.user?.id ?? null
  const isCustomer = session?.user?.role === "CUSTOMER"
  const accountKey = userId && isCustomer ? userId : null

  const [cart, setCart] = useState<CartData | null>(null)
  const [prevAccountKey, setPrevAccountKey] = useState<string | null>(accountKey)
  const [loadingCart, setLoadingCart] = useState(false)
  const [addingProductId, setAddingProductId] = useState<string | null>(null)
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null)
  const [removingProductId, setRemovingProductId] = useState<string | null>(null)
  const [isCartMutating, setIsCartMutating] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)

  const accountKeyRef = useRef<string | null>(accountKey)
  const accountGenerationRef = useRef(0)
  const mutationVersionRef = useRef(0)
  const mutatingRef = useRef(false)

  if (accountKey !== prevAccountKey) {
    setPrevAccountKey(accountKey)
    setCart(null)
    setLoadingCart(false)
    setAddingProductId(null)
    setUpdatingProductId(null)
    setRemovingProductId(null)
    setIsCartMutating(false)
    setCartError(null)
  }

  const activeCart = accountKey ? cart : null

  const fetchCart = useCallback(
    async (isCancelled?: () => boolean) => {
      if (isPending || !accountKey) return

      const requestAccountKey = accountKey
      const requestGeneration = accountGenerationRef.current
      const cartLoadVersion = mutationVersionRef.current

      await Promise.resolve()
      if (isCancelled?.()) return

      setLoadingCart(true)
      setCartError(null)

      try {
        const response = await fetch("/api/v1/cart", {
          credentials: "include",
          cache: "no-store",
        })

        if (
          isCancelled?.() ||
          requestAccountKey !== accountKeyRef.current ||
          requestGeneration !== accountGenerationRef.current ||
          cartLoadVersion !== mutationVersionRef.current
        ) {
          return
        }

        const body = (await response.json().catch(() => ({}))) as {
          message?: string
          data?: CartData
        }

        if (
          isCancelled?.() ||
          requestAccountKey !== accountKeyRef.current ||
          requestGeneration !== accountGenerationRef.current ||
          cartLoadVersion !== mutationVersionRef.current
        ) {
          return
        }

        if (response.status === 401) {
          setCart(null)
          return
        }

        if (!response.ok || !body.data) {
          setCartError(body.message || "Unable to load your shopping cart.")
          return
        }

        setCart(body.data)
      } catch {
        if (
          !isCancelled?.() &&
          requestAccountKey === accountKeyRef.current &&
          requestGeneration === accountGenerationRef.current &&
          cartLoadVersion === mutationVersionRef.current
        ) {
          setCartError("Unable to load your shopping cart. Please try again.")
        }
      } finally {
        if (
          !isCancelled?.() &&
          requestAccountKey === accountKeyRef.current &&
          requestGeneration === accountGenerationRef.current
        ) {
          setLoadingCart(false)
        }
      }
    },
    [accountKey, isPending],
  )

  useEffect(() => {
    const accountChanged = accountKeyRef.current !== accountKey
    accountKeyRef.current = accountKey

    if (accountChanged) {
      accountGenerationRef.current += 1
      mutationVersionRef.current += 1
      mutatingRef.current = false
    }

    if (isPending || !accountKey) return

    let ignore = false
    void Promise.resolve().then(() => {
      if (!ignore) {
        void fetchCart(() => ignore)
      }
    })

    return () => {
      ignore = true
    }
  }, [accountKey, isPending, fetchCart])

  const redirectToLogin = useCallback(
    (pendingIntent?: {
      productId: string
      qty: number
      productName?: string
    }) => {
      const returnPath =
        getSafeInternalPath(`${pathname}${window.location.search}`) || "/"

      if (pendingIntent) {
        savePendingCartIntent({
          productId: pendingIntent.productId,
          qty: pendingIntent.qty,
          productName: pendingIntent.productName,
          returnUrl: returnPath,
        })
      }

      router.push(`/login?next=${encodeURIComponent(returnPath)}`)
    },
    [pathname, router],
  )

  async function refreshCart() {
    await fetchCart()
  }

  const runCartMutation = useCallback(
    async (options: {
      url: string
      method: "POST" | "PATCH" | "DELETE"
      body?: Record<string, unknown>
      setPendingProduct: (value: string | null) => void
      productId: string
      fallbackError: string
      successMessage: string
      nonCustomerMessage?: string
      pendingIntent?: {
        productId: string
        qty: number
        productName?: string
      }
    }) => {
      if (isPending) return

      if (!userId) {
        redirectToLogin(options.pendingIntent)
        return
      }

      if (!isCustomer) {
        toast.error(
          options.nonCustomerMessage ||
            "Only customer accounts can manage the cart.",
        )
        return
      }

      if (mutatingRef.current) return

      const requestAccountKey = accountKey
      const requestGeneration = accountGenerationRef.current

      mutatingRef.current = true
      setIsCartMutating(true)
      options.setPendingProduct(options.productId)

      try {
        const response = await fetch(options.url, {
          method: options.method,
          headers: options.body
            ? { "Content-Type": "application/json" }
            : undefined,
          credentials: "include",
          body: options.body ? JSON.stringify(options.body) : undefined,
        })

        if (
          requestAccountKey !== accountKeyRef.current ||
          requestGeneration !== accountGenerationRef.current
        ) {
          return
        }

        const body = (await response.json().catch(() => ({}))) as {
          message?: string
          data?: CartData
        }

        if (
          requestAccountKey !== accountKeyRef.current ||
          requestGeneration !== accountGenerationRef.current
        ) {
          return
        }

        if (response.status === 401) {
          mutationVersionRef.current += 1
          setCart(null)
          redirectToLogin(options.pendingIntent)
          return
        }

        if (!response.ok || !body.data) {
          toast.error(body.message || options.fallbackError)
          return
        }

        mutationVersionRef.current += 1
        setCart(body.data)
        setCartError(null)
        toast.success(options.successMessage)
      } catch {
        if (
          requestAccountKey === accountKeyRef.current &&
          requestGeneration === accountGenerationRef.current
        ) {
          toast.error("Something went wrong. Please try again.")
        }
      } finally {
        if (
          requestAccountKey === accountKeyRef.current &&
          requestGeneration === accountGenerationRef.current
        ) {
          mutatingRef.current = false
          setIsCartMutating(false)
          options.setPendingProduct(null)
        }
      }
    },
    [accountKey, isCustomer, isPending, redirectToLogin, userId],
  )

  const addToCart = useCallback(
    async (productId: string, qty: number, productName?: string) => {
      await runCartMutation({
        url: "/api/v1/cart/items",
        method: "POST",
        body: { productId, qty },
        setPendingProduct: setAddingProductId,
        productId,
        fallbackError: "Unable to add item.",
        successMessage: productName
          ? `${productName} added to cart.`
          : "Item added to cart.",
        nonCustomerMessage: "Only customer accounts can add items to the cart.",
        pendingIntent: { productId, qty, productName },
      })
    },
    [runCartMutation],
  )

  useEffect(() => {
    if (isPending || !userId) return

    if (!isCustomer) {
      clearPendingCartIntent()
      return
    }

    const intent = readValidPendingCartIntent()
    if (!intent) return

    const currentComparable = getComparablePath(
      `${pathname}${window.location.search}`,
    )
    const targetComparable = getComparablePath(intent.returnUrl)

    if (currentComparable !== targetComparable) return
    if (mutatingRef.current) return

    clearPendingCartIntent()
    void addToCart(intent.productId, intent.qty, intent.productName)
  }, [isPending, userId, isCustomer, pathname, addToCart])

  async function updateCartItem(productId: string, qty: number) {
    await runCartMutation({
      url: `/api/v1/cart/items/${encodeURIComponent(productId)}`,
      method: "PATCH",
      body: { qty },
      setPendingProduct: setUpdatingProductId,
      productId,
      fallbackError: "Unable to update item quantity.",
      successMessage: "Cart quantity updated.",
    })
  }

  async function removeCartItem(productId: string) {
    await runCartMutation({
      url: `/api/v1/cart/items/${encodeURIComponent(productId)}`,
      method: "DELETE",
      setPendingProduct: setRemovingProductId,
      productId,
      fallbackError: "Unable to remove item.",
      successMessage: "Item removed from cart.",
    })
  }

  return (
    <CartContext.Provider
      value={{
        cart: activeCart,
        totalQty: activeCart?.totalQty ?? 0,
        loadingCart,
        addingProductId,
        updatingProductId,
        removingProductId,
        isCartMutating,
        cartError,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within CartProvider")
  }
  return context
}
