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

  function redirectToLogin() {
    const returnPath = `${pathname}${window.location.search}`
    router.push(`/login?next=${encodeURIComponent(returnPath)}`)
  }

  async function refreshCart() {
    await fetchCart()
  }

  async function runCartMutation(options: {
    url: string
    method: "POST" | "PATCH" | "DELETE"
    body?: Record<string, unknown>
    setPendingProduct: (value: string | null) => void
    productId: string
    fallbackError: string
    successMessage: string
    nonCustomerMessage?: string
  }) {
    if (isPending) return

    if (!userId) {
      redirectToLogin()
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
        redirectToLogin()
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
  }

  async function addToCart(
    productId: string,
    qty: number,
    productName?: string,
  ) {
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
    })
  }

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
