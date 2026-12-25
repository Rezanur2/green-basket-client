"use client"

import Image from "next/image"
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  Minus,
  Package,
  Plus,
  Store,
  Trash2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { CartData, CartItem, CartWarning } from "@/types/cart"

export const DELIVERY_FEE_PER_STORE_MINOR = 6000

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

interface StoreGroup {
  storeId: string
  storeName: string
  items: CartItem[]
}

interface CheckoutSummaryCardProps {
  cart: CartData
  warnings: CartWarning[]
  totalMinor: number
  deliveryFeeMinor: number
  storeCount: number
  submitDisabled: boolean
  isSubmitting: boolean
  isCheckoutLocked: boolean
  updatingProductId: string | null
  removingProductId: string | null
  isCartMutating: boolean
  onUpdateQty: (productId: string, qty: number) => Promise<void>
  onRemoveItem: (productId: string) => Promise<void>
  onSubmit: () => void
}

export function groupCartItemsByStore(items: CartItem[]): StoreGroup[] {
  const groups = new Map<string, StoreGroup>()

  for (const item of items) {
    const existing = groups.get(item.storeId)
    if (existing) {
      existing.items.push(item)
    } else {
      groups.set(item.storeId, {
        storeId: item.storeId,
        storeName: item.storeName,
        items: [item],
      })
    }
  }

  return Array.from(groups.values())
}

export function CheckoutSummaryCard({
  cart,
  warnings,
  totalMinor,
  deliveryFeeMinor,
  storeCount,
  submitDisabled,
  isSubmitting,
  isCheckoutLocked,
  updatingProductId,
  removingProductId,
  isCartMutating,
  onUpdateQty,
  onRemoveItem,
  onSubmit,
}: CheckoutSummaryCardProps) {
  const storeGroups = groupCartItemsByStore(cart.items)
  const warningByProductId = new Map(
    warnings.map((warning) => [warning.productId, warning])
  )

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader className="flex flex-row items-center justify-between border-b">
        <CardTitle className="text-lg font-semibold">Order Summary</CardTitle>
        <span className="text-xs text-muted-foreground">
          {storeCount} {storeCount === 1 ? "store" : "stores"} · {cart.totalQty}{" "}
          {cart.totalQty === 1 ? "item" : "items"}
        </span>
      </CardHeader>

      <CardContent className="space-y-4 text-sm">
        <div className="space-y-4">
          {storeGroups.map((group) => (
            <div
              key={group.storeId}
              className="space-y-2.5 border-b border-border pb-4 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between text-xs font-medium text-foreground">
                <span className="flex items-center gap-1.5">
                  <Store className="size-3.5 text-primary" aria-hidden="true" />
                  {group.storeName}
                </span>
                <span className="text-muted-foreground">
                  Delivery {currency.format(DELIVERY_FEE_PER_STORE_MINOR / 100)}
                </span>
              </div>

              <div className="space-y-2.5">
                {group.items.map((item) => {
                  const warning = warningByProductId.get(item.productId)
                  const recoverableStock = Math.min(
                    item.stock,
                    warning?.availableStock ?? item.stock
                  )

                  const canAdjustStock =
                    recoverableStock > 0 &&
                    (warning
                      ? warning.code === "INSUFFICIENT_STOCK"
                      : item.isAvailable)
                  const hasIssue =
                    Boolean(warning) ||
                    !item.isAvailable ||
                    item.qty > item.stock
                  const isBusy =
                    isSubmitting ||
                    isCheckoutLocked ||
                    isCartMutating ||
                    updatingProductId === item.productId ||
                    removingProductId === item.productId

                  return (
                    <div key={item.productId} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-white">
                            {item.imageUrl ? (
                              <Image
                                unoptimized
                                fill
                                src={item.imageUrl}
                                alt={item.name}
                                sizes="44px"
                                className="object-contain p-1"
                              />
                            ) : (
                              <div className="grid size-full place-items-center">
                                <Package
                                  className="size-4 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {item.name}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Qty {item.qty} ×{" "}
                              {currency.format(item.effectivePriceMinor / 100)}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 font-medium text-foreground tabular-nums">
                          {currency.format(item.lineTotalMinor / 100)}
                        </span>
                      </div>

                      {hasIssue && (
                        <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                          <div className="flex items-start gap-2">
                            <AlertTriangle
                              className="mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <p className="flex-1">
                              {warning?.message ||
                                (!item.isAvailable
                                  ? `${item.name} is currently unavailable.`
                                  : `Only ${item.stock} available in stock.`)}
                            </p>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {canAdjustStock && (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-xs"
                                  aria-label={`Decrease ${item.name} quantity`}
                                  disabled={isBusy || item.qty <= 1}
                                  onClick={() =>
                                    void onUpdateQty(
                                      item.productId,
                                      Math.min(item.qty - 1, recoverableStock)
                                    )
                                  }
                                >
                                  <Minus className="size-3" />
                                </Button>
                                <span className="px-1 font-medium tabular-nums">
                                  {item.qty}
                                </span>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-xs"
                                  aria-label={`Increase ${item.name} quantity`}
                                  disabled={
                                    isBusy || item.qty >= recoverableStock
                                  }
                                  onClick={() =>
                                    void onUpdateQty(
                                      item.productId,
                                      item.qty + 1
                                    )
                                  }
                                >
                                  <Plus className="size-3" />
                                </Button>
                                {item.qty > recoverableStock && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void onUpdateQty(
                                        item.productId,
                                        recoverableStock
                                      )
                                    }
                                  >
                                    Adjust to {recoverableStock}
                                  </Button>
                                )}
                              </>
                            )}
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              disabled={isBusy}
                              onClick={() => void onRemoveItem(item.productId)}
                              className="ml-auto gap-1"
                            >
                              <Trash2 className="size-3" aria-hidden="true" />
                              Remove
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Subtotal ({cart.totalQty} items)</span>
            <span className="font-medium text-foreground tabular-nums">
              {currency.format(cart.subtotalMinor / 100)}
            </span>
          </div>

          <div className="flex items-center justify-between text-muted-foreground">
            <span>Included discount savings</span>
            <span className="font-medium text-secondary tabular-nums dark:text-primary">
              {cart.discountMinor > 0
                ? `-${currency.format(cart.discountMinor / 100)}`
                : currency.format(0)}
            </span>
          </div>

          <div className="flex items-center justify-between text-muted-foreground">
            <span>
              Delivery fee (
              {currency.format(DELIVERY_FEE_PER_STORE_MINOR / 100)} ×{" "}
              {storeCount} {storeCount === 1 ? "store" : "stores"})
            </span>
            <span className="font-medium text-foreground tabular-nums">
              {currency.format(deliveryFeeMinor / 100)}
            </span>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span className="text-sm font-semibold text-foreground">
            Total payable
          </span>
          <span className="text-2xl font-semibold text-foreground tabular-nums">
            {currency.format(totalMinor / 100)}
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex-col gap-2 border-t bg-transparent">
        <Button
          type="button"
          disabled={submitDisabled}
          onClick={onSubmit}
          className="h-11 w-full gap-2 text-sm font-semibold"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Placing Order...
            </>
          ) : (
            <>
              Place Order · {currency.format(totalMinor / 100)}
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
