"use client"

import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useCart } from "@/features/cart/cart-context"
import { authClient } from "@/lib/auth-client"

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

function CartDrawerSkeleton() {
  return (
    <div role="status" className="space-y-4 p-5">
      <span className="sr-only">Loading cart items</span>
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="flex items-start gap-3 border-b border-border pb-4 last:border-b-0"
        >
          <Skeleton className="size-16 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-28" />
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="h-7 w-24 rounded-md" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function CartDrawer() {
  const { data: session } = authClient.useSession()
  const isCustomer = session?.user?.role === "CUSTOMER"

  const {
    cart,
    totalQty,
    loadingCart,
    updatingProductId,
    removingProductId,
    isCartMutating,
    cartError,
    isDrawerOpen,
    setDrawerOpen,
    refreshCart,
    updateCartItem,
    removeCartItem,
  } = useCart()

  if (!isCustomer) {
    return null
  }

  const hasItems = Boolean(cart && cart.items.length > 0)
  const hasInvalidItems = Boolean(
    cart &&
    (cart.warnings.length > 0 ||
      cart.items.some((item) => !item.isAvailable || item.qty > item.stock))
  )

  const checkoutDisabled =
    !cart ||
    cart.items.length === 0 ||
    hasInvalidItems ||
    loadingCart ||
    isCartMutating ||
    Boolean(cartError)

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent className="w-full max-w-md p-0 sm:max-w-md">
        <SheetHeader className="px-5 pt-5 pr-14 pb-4">
          <SheetTitle className="flex items-center gap-2 text-lg font-semibold">
            <span>My Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-secondary tabular-nums dark:text-primary">
              {totalQty}
            </span>
          </SheetTitle>
          <p className="text-xs text-muted-foreground">
            {totalQty === 1
              ? "1 item in your basket"
              : `${totalQty} items in your basket`}
          </p>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loadingCart && !cart && !cartError ? (
            <CartDrawerSkeleton />
          ) : cartError && !cart ? (
            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
              <AlertCircle
                className="size-8 text-destructive"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-foreground">
                Unable to load your cart
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{cartError}</p>
              <Button
                type="button"
                size="sm"
                onClick={() => void refreshCart()}
                className="mt-4 gap-1.5"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : !hasItems || !cart ? (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
              <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
                <ShoppingBag className="size-6" aria-hidden="true" />
              </div>
              <p className="mt-3 text-base font-semibold text-foreground">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add fresh groceries from local stores to start your order.
              </p>
              <Link
                href="/shop"
                onClick={() => setDrawerOpen(false)}
                className={buttonVariants({
                  size: "sm",
                  className: "mt-5 px-5",
                })}
              >
                Continue Shopping
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {cartError && (
                <div className="p-4">
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                      <span>{cartError}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void refreshCart()}
                        className="shrink-0 gap-1"
                      >
                        <RefreshCw className="size-3" aria-hidden="true" />
                        Retry
                      </Button>
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {cart.items.map((item) => {
                const warning = cart.warnings.find(
                  (entry) => entry.productId === item.productId
                )
                const isUpdating = updatingProductId === item.productId
                const isRemoving = removingProductId === item.productId
                const isBusy = isUpdating || isRemoving
                const canDecrease =
                  warning?.code !== "UNAVAILABLE" &&
                  item.stock > 0 &&
                  item.qty > 1 &&
                  (item.isAvailable || warning?.code === "INSUFFICIENT_STOCK")

                const canIncrease =
                  !warning && item.isAvailable && item.qty < item.stock

                const warningMessage =
                  warning?.message ??
                  (!item.isAvailable
                    ? "This product is currently unavailable. Please remove it to checkout."
                    : item.qty > item.stock
                      ? `Only ${item.stock} unit(s) available in stock.`
                      : null)

                return (
                  <div
                    key={item.productId}
                    className={`flex gap-3.5 px-5 py-4 transition-opacity ${
                      isBusy ? "opacity-60" : ""
                    }`}
                  >
                    <Link
                      href={`/products/${item.productId}`}
                      onClick={() => setDrawerOpen(false)}
                      className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.imageUrl ? (
                        <Image
                          unoptimized
                          fill
                          src={item.imageUrl}
                          alt={item.name}
                          sizes="64px"
                          className="object-contain p-1.5"
                        />
                      ) : (
                        <div className="grid size-full place-items-center">
                          <Package
                            className="size-5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-muted-foreground">
                            {item.storeName}
                          </p>
                          <Link
                            href={`/products/${item.productId}`}
                            onClick={() => setDrawerOpen(false)}
                            className="block truncate rounded-sm text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {item.unit} ·{" "}
                            {currency.format(item.effectivePriceMinor / 100)}
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${item.name} from cart`}
                          disabled={isCartMutating}
                          onClick={() => void removeCartItem(item.productId)}
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>

                      {warningMessage && (
                        <Alert
                          variant="destructive"
                          className="mt-2 px-2.5 py-1.5"
                        >
                          <AlertTriangle
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <AlertDescription className="text-[11px]">
                            {warningMessage}
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-[#789B86] bg-background dark:border-[#789B86]">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Decrease quantity of ${item.name}`}
                            disabled={!canDecrease || isCartMutating}
                            onClick={() =>
                              void updateCartItem(
                                item.productId,
                                Math.min(item.qty - 1, item.stock)
                              )
                            }
                            className="h-8 w-8 rounded-r-none hover:bg-[#E8F4E7] hover:text-secondary disabled:opacity-40 dark:hover:bg-muted dark:hover:text-foreground"
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <span
                            aria-live="polite"
                            className="min-w-8 text-center text-xs font-medium tabular-nums"
                          >
                            {isUpdating ? "..." : item.qty}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Increase quantity of ${item.name}`}
                            disabled={!canIncrease || isCartMutating}
                            onClick={() =>
                              void updateCartItem(item.productId, item.qty + 1)
                            }
                            className="h-8 w-8 rounded-l-none hover:bg-[#E8F4E7] hover:text-secondary disabled:opacity-40 dark:hover:bg-muted dark:hover:text-foreground"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>

                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {currency.format(item.lineTotalMinor / 100)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {hasItems && cart && (
          <div className="space-y-3 border-t border-border bg-card p-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Total quantity</span>
                <span className="font-medium text-foreground tabular-nums">
                  {cart.totalQty} {cart.totalQty === 1 ? "item" : "items"}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-foreground">Subtotal</span>
                <span className="text-lg font-semibold text-foreground tabular-nums">
                  {currency.format(cart.totalMinor / 100)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Delivery fees calculated at checkout.
              </p>
            </div>

            {hasInvalidItems && (
              <p className="text-xs text-destructive">
                Resolve unavailable or over-stock items before checkout.
              </p>
            )}

            <div className="flex flex-col gap-2">
              {checkoutDisabled ? (
                <Button
                  type="button"
                  disabled
                  className="h-10 w-full gap-2 text-sm font-semibold"
                >
                  Proceed to Checkout
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <Link
                  href="/checkout"
                  onClick={() => setDrawerOpen(false)}
                  className={buttonVariants({
                    className: "h-10 w-full gap-2 text-sm font-semibold",
                  })}
                >
                  Proceed to Checkout
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className={buttonVariants({
                    variant: "outline",
                    className: "h-9 w-full text-xs",
                  })}
                >
                  View Cart
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDrawerOpen(false)}
                  className="h-9 w-full text-xs"
                >
                  Continue Shopping
                </Button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
