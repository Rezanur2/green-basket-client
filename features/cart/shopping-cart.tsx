"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
  ShieldAlert,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useCart } from "@/features/cart/cart-context"
import { CartItemRow } from "@/features/cart/cart-item"
import { CartSummary } from "@/features/cart/cart-summary"
import { authClient } from "@/lib/auth-client"

function CartSkeleton() {
  return (
    <div
      role="status"
      className="@container mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading shopping cart</span>

      <div className="grid grid-cols-1 gap-6 @[60rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="border-b">
            <Skeleton className="h-6 w-40" />
          </CardHeader>

          <CardContent className="divide-y p-0">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Skeleton className="size-20 shrink-0 rounded-lg" />

                  <div className="min-w-0 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-32 max-w-full sm:w-48" />
                    <Skeleton className="h-3 w-32 max-w-full" />
                  </div>
                </div>

                <Skeleton className="h-8 w-28 shrink-0" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <Skeleton className="h-6 w-32" />
          </CardHeader>

          <CardContent className="space-y-3 pt-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-11 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function ShoppingCart({ basePath = "" }: { basePath?: string }) {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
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

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?next=${encodeURIComponent(basePath + "/cart")}`)
    }
  }, [isPending, user, router, basePath])

  return (
    <div className="bg-background">
      <div
        className={
          basePath
            ? "rounded-2xl border border-primary/15 bg-sidebar-accent/70 text-secondary dark:text-foreground"
            : "border-b border-border bg-sidebar-accent text-foreground dark:bg-muted/40"
        }
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
          >
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="font-medium text-foreground">My Cart</span>
          </nav>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            My Cart
          </h1>
        </div>
      </div>

      {isPending || !user || (isCustomer && loadingCart && !cart && !cartError) ? (
        <CartSkeleton />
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
              Only customer accounts can view and manage a shopping cart.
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
        <div className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6">
          <Card className="p-6 text-center">
            <AlertCircle
              className="mx-auto size-8 text-destructive"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-lg font-semibold text-foreground">
              Unable to load your cart
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{cartError}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                type="button"
                onClick={() => void refreshCart()}
                className="gap-1.5 border border-transparent"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Retry
              </Button>
              <Link
                href="/shop"
                className={buttonVariants({
                  variant: "outline",
                })}
              >
                Continue Shopping
              </Link>
            </div>
          </Card>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <div className="mx-auto w-full max-w-xl px-4 py-14 text-center sm:px-6">
          <Card className="p-8">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
              <ShoppingBag className="size-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-foreground">
              Your cart is empty
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Add fresh groceries from local stores to start your order.
            </p>
            <Link
              href="/shop"
              className={buttonVariants({
                className: "mt-6 h-10 border border-transparent px-6",
              })}
            >
              Continue Shopping
            </Link>
          </Card>
        </div>
      ) : (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="@container mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
        >
          {cartError && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{cartError}</span>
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
          )}

          <div className="grid grid-cols-1 items-start gap-6 @[60rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="min-w-0 gap-0 py-0">
              <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-4 sm:px-5">
                <CardTitle className="text-base font-semibold">
                  Basket items ({cart.items.length})
                </CardTitle>
                <Link
                  href="/shop"
                  className="text-sm font-medium text-secondary hover:underline dark:text-primary"
                >
                  Add more items
                </Link>
              </CardHeader>

              <CardContent className="divide-y divide-border p-0">
                {cart.items.map((item) => {
                  const itemWarning = cart.warnings.find(
                    (warning) => warning.productId === item.productId,
                  )
                  return (
                    <CartItemRow
                      key={item.productId}
                      item={item}
                      warning={itemWarning}
                      isUpdating={updatingProductId === item.productId}
                      isRemoving={removingProductId === item.productId}
                      isCartMutating={isCartMutating}
                      onUpdateQty={updateCartItem}
                      onRemove={removeCartItem}
                    />
                  )
                })}
              </CardContent>
            </Card>

            <CartSummary
              checkoutHref={`${basePath}/checkout`}
              cart={cart}
              loadingCart={loadingCart}
              isCartMutating={isCartMutating}
              cartError={cartError}
            />
          </div>
        </motion.div>
      )}
    </div>
  )
}
