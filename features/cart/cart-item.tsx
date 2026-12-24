"use client"

import Image from "next/image"
import Link from "next/link"
import { AlertTriangle, Minus, Package, Plus, Trash2 } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import type { CartItem, CartWarning } from "@/features/cart/cart-context"

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

interface CartItemRowProps {
  item: CartItem
  warning?: CartWarning
  isUpdating: boolean
  isRemoving: boolean
  isCartMutating: boolean
  onUpdateQty: (productId: string, qty: number) => Promise<void>
  onRemove: (productId: string) => Promise<void>
}

export function CartItemRow({
  item,
  warning,
  isUpdating,
  isRemoving,
  isCartMutating,
  onUpdateQty,
  onRemove,
}: CartItemRowProps) {
  const canDecrease = item.isAvailable && item.stock > 0 && item.qty > 1

  const canIncrease = item.isAvailable && item.qty < item.stock
  const isBusy = isUpdating || isRemoving

  function handleDecrease() {
    if (!canDecrease || isCartMutating) return

    const nextQty = Math.min(item.qty - 1, item.stock)
    void onUpdateQty(item.productId, nextQty)
  }

  function handleIncrease() {
    if (!canIncrease || isCartMutating) return
    void onUpdateQty(item.productId, item.qty + 1)
  }

  const warningMessage =
    warning?.message ??
    (!item.isAvailable
      ? "This product is currently unavailable. Please remove it to checkout."
      : item.qty > item.stock
        ? `Only ${item.stock} unit(s) available in stock.`
        : null)

  return (
    <div
      className={`flex flex-col gap-3 p-4 transition-opacity sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5 ${
        isBusy ? "opacity-60" : ""
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <Link
          href={`/products/${item.productId}`}
          className="relative size-18 shrink-0 overflow-hidden rounded-lg border border-border bg-white sm:size-20"
        >
          {item.imageUrl ? (
            <Image
              unoptimized
              fill
              src={item.imageUrl}
              alt={item.name}
              className="object-contain p-1.5"
            />
          ) : (
            <div className="grid size-full place-items-center">
              <Package className="size-7 text-muted-foreground" />
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-muted-foreground">
            {item.storeName}
          </p>
          <Link
            href={`/products/${item.productId}`}
            className="mt-0.5 block truncate text-sm font-semibold text-foreground hover:text-primary sm:text-base"
          >
            {item.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {item.unit} · {currency.format(item.effectivePriceMinor / 100)} each
            {item.discountPriceMinor !== null &&
              item.effectivePriceMinor < item.priceMinor && (
                <del className="ml-1.5 text-muted-foreground/70">
                  {currency.format(item.priceMinor / 100)}
                </del>
              )}
          </p>

          {warningMessage && (
            <Alert variant="destructive" className="mt-2.5 px-3 py-2">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs">
                {warningMessage}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end sm:gap-5">
        <div className="inline-flex items-center rounded-lg border border-border bg-background">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Decrease quantity of ${item.name}`}
            disabled={!canDecrease || isCartMutating}
            onClick={handleDecrease}
          >
            <Minus className="size-3.5" />
          </Button>
          <span
            aria-live="polite"
            className="min-w-9 text-center text-sm font-medium tabular-nums"
          >
            {isUpdating ? "..." : item.qty}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Increase quantity of ${item.name}`}
            disabled={!canIncrease || isCartMutating}
            onClick={handleIncrease}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>

        <p className="min-w-22 text-right text-sm font-semibold text-foreground tabular-nums sm:text-base">
          {currency.format(item.lineTotalMinor / 100)}
        </p>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${item.name} from cart`}
          disabled={isCartMutating}
          onClick={() => void onRemove(item.productId)}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
