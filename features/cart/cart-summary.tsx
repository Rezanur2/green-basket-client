"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Truck } from "lucide-react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { CartData } from "@/features/cart/cart-context"

const DELIVERY_FEE_PER_STORE_MINOR = 6000

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

interface CartSummaryProps {
  cart: CartData
  loadingCart: boolean
  isCartMutating: boolean
  cartError: string | null
}

export function CartSummary({
  cart,
  loadingCart,
  isCartMutating,
  cartError,
}: CartSummaryProps) {
  const [checkoutNoticeVisible, setCheckoutNoticeVisible] = useState(false)

  const storeCount = new Set(
    cart.items
      .filter((item) => item.storeId)
      .map((item) => item.storeId),
  ).size

  const estimatedDeliveryMinor = storeCount * DELIVERY_FEE_PER_STORE_MINOR
  const estimatedTotalMinor = cart.totalMinor + estimatedDeliveryMinor

  const hasInvalidItems =
    cart.warnings.length > 0 ||
    cart.items.some((item) => !item.isAvailable || item.qty > item.stock)

  const checkoutDisabled =
    cart.items.length === 0 ||
    hasInvalidItems ||
    loadingCart ||
    isCartMutating ||
    Boolean(cartError)

  function handleCheckoutClick() {
    if (checkoutDisabled) return
    setCheckoutNoticeVisible(true)
    toast.info("Checkout will be available in the next update.")
  }

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold">Order Summary</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Total quantity</span>
          <span className="font-medium text-foreground tabular-nums">
            {cart.totalQty} {cart.totalQty === 1 ? "item" : "items"}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Stores</span>
          <span className="font-medium text-foreground tabular-nums">
            {storeCount} {storeCount === 1 ? "store" : "stores"}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span className="font-medium text-foreground tabular-nums">
            {currency.format(cart.subtotalMinor / 100)}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Store savings (included)</span>
          <span className="font-medium text-secondary tabular-nums dark:text-primary">
            {cart.discountMinor > 0
              ? `-${currency.format(cart.discountMinor / 100)}`
              : currency.format(0)}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Estimated delivery</span>
          <span className="font-medium text-foreground tabular-nums">
            {currency.format(estimatedDeliveryMinor / 100)}
          </span>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-[#E8F4E7]/70 p-3 text-xs text-secondary dark:bg-muted/60 dark:text-primary">
          <Truck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>৳60 delivery fee per store. Final amount confirmed at checkout.</p>
        </div>

        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span className="text-sm font-semibold text-foreground">
            Estimated total
          </span>
          <span className="text-2xl font-semibold text-foreground tabular-nums">
            {currency.format(estimatedTotalMinor / 100)}
          </span>
        </div>

        {hasInvalidItems && (
          <p className="text-xs text-destructive">
            Resolve unavailable or over-stock items before checkout.
          </p>
        )}

        {checkoutNoticeVisible && !checkoutDisabled && (
          <p className="text-xs text-muted-foreground">
            Checkout is temporarily unavailable until the checkout flow is
            enabled.
          </p>
        )}
      </CardContent>

      <CardFooter className="flex-col gap-2.5 border-t bg-transparent">
        <Button
          type="button"
          disabled={checkoutDisabled}
          onClick={handleCheckoutClick}
          className="h-11 w-full gap-2 text-sm font-semibold"
        >
          Proceed to Checkout
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>

        <Link
          href="/shop"
          className={buttonVariants({
            variant: "outline",
            className: "h-10 w-full text-sm",
          })}
        >
          Continue Shopping
        </Link>
      </CardFooter>
    </Card>
  )
}
