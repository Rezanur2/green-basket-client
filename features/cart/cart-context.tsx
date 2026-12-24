"use client"

import {
  createContext,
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
  addToCart: (
    productId: string,
    qty: number,
    productName?: string,
  ) => Promise<void>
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

  const accountKeyRef = useRef<string | null>(accountKey)
  const mutationVersionRef = useRef(0)
  const mutatingRef = useRef(false)

  if (accountKey !== prevAccountKey) {
    setPrevAccountKey(accountKey)
    setCart(null)
    setLoadingCart(false)
    setAddingProductId(null)
  }

  const activeCart = accountKey ? cart : null

  useEffect(() => {
    const accountChanged = accountKeyRef.current !== accountKey
    accountKeyRef.current = accountKey

    if (accountChanged) {
      mutationVersionRef.current += 1
      mutatingRef.current = false
    }

    if (isPending || !accountKey) return

    let ignore = false
    const cartLoadVersion = mutationVersionRef.current

    async function loadCart() {
      setLoadingCart(true)

      try {
        const response = await fetch("/api/v1/cart", {
          credentials: "include",
          cache: "no-store",
        })

        if (ignore || cartLoadVersion !== mutationVersionRef.current) {
          return
        }

        if (!response.ok) {
          if (response.status === 401) setCart(null)
          return
        }

        const body = (await response.json()) as { data?: CartData }

        if (!ignore && cartLoadVersion === mutationVersionRef.current) {
          setCart(body.data ?? null)
        }
      } catch {
        // Keep current cart state if initial fetch fails.
      } finally {
        if (!ignore) setLoadingCart(false)
      }
    }

    void loadCart()

    return () => {
      ignore = true
    }
  }, [accountKey, isPending])

  function redirectToLogin() {
    const returnPath = `${pathname}${window.location.search}`
    router.push(`/login?next=${encodeURIComponent(returnPath)}`)
  }

  async function addToCart(
    productId: string,
    qty: number,
    productName?: string,
  ) {
    if (isPending) return

    if (!userId) {
      redirectToLogin()
      return
    }

    if (!isCustomer) {
      toast.error("Only customer accounts can add items to the cart.")
      return
    }

    if (mutatingRef.current) return

    const requestAccountKey = accountKey

    mutatingRef.current = true
    setAddingProductId(productId)

    try {
      const response = await fetch("/api/v1/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId, qty }),
      })

      if (requestAccountKey !== accountKeyRef.current) return

      const body = (await response.json().catch(() => ({}))) as {
        message?: string
        data?: CartData
      }

      if (requestAccountKey !== accountKeyRef.current) return

      if (response.status === 401) {
        mutationVersionRef.current += 1
        setCart(null)
        redirectToLogin()
        return
      }

      if (!response.ok || !body.data) {
        toast.error(body.message || "Unable to add item.")
        return
      }

      mutationVersionRef.current += 1
      setCart(body.data)

      toast.success(
        productName
          ? `${productName} added to cart.`
          : "Item added to cart.",
      )
    } catch {
      if (requestAccountKey === accountKeyRef.current) {
        toast.error("Something went wrong. Please try again.")
      }
    } finally {
      if (requestAccountKey === accountKeyRef.current) {
        mutatingRef.current = false
        setAddingProductId(null)
      }
    }
  }

  return (
    <CartContext.Provider
      value={{
        cart: activeCart,
        totalQty: activeCart?.totalQty ?? 0,
        loadingCart,
        addingProductId,
        addToCart,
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
