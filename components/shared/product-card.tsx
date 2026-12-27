"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Minus, Plus } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCart } from "@/features/cart/cart-context"
import { authClient } from "@/lib/auth-client"

export interface ShopProduct {
  _id: string
  name: string
  categoryName: string
  storeName: string
  unit: string
  imageUrl: string
  priceMinor: number
  effectivePriceMinor: number
  stock: number
}

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

const actionTransition =
  "motion-safe:transition-[color,background-color,border-color,box-shadow,transform,translate]"
const actionLinkHover = `${actionTransition} motion-safe:hover:-translate-y-0.5`
const actionButtonHover = `${actionTransition} motion-safe:enabled:hover:-translate-y-0.5`

export function stockStatus(stock: number) {
  if (stock <= 0) {
    return {
      label: "Out of stock",
      color: "text-destructive",
    }
  }

  if (stock <= 5) {
    return {
      label: `Low stock (${stock} left)`,
      color: "text-amber-700 dark:text-amber-400",
    }
  }

  return {
    label: `In stock (${stock} left)`,
    color: "text-secondary dark:text-primary",
  }
}

export function ProductCard({
  product,
  offer = false,
  compact = false,
}: {
  product: ShopProduct
  offer?: boolean
  compact?: boolean
}) {
  const reduceMotion = useReducedMotion()
  const { data: session, isPending } = authClient.useSession()
  const {
    cart,
    loadingCart,
    cartError,
    isCartMutating,
    addToCart,
    addingProductId,
    updateCartItem,
    removeCartItem,
  } = useCart()
  const { priceMinor, effectivePriceMinor, stock } = product
  const isGuest = !session?.user
  const isCustomer = session?.user?.role === "CUSTOMER"
  const isAdding = addingProductId === product._id
  const cartItem = isCustomer
    ? cart?.items.find((item) => item.productId === product._id)
    : undefined

  const quantity = cartItem?.qty ?? 0
  const availableStock = Math.min(stock, cartItem?.stock ?? stock)

  const controlsDisabled =
    isPending ||
    isCartMutating ||
    (isCustomer && (loadingCart || !cart || Boolean(cartError)))

  const canAdd = stock > 0 && (isGuest || isCustomer) && !controlsDisabled

  const canIncrease =
    !controlsDisabled &&
    Boolean(cartItem?.isAvailable) &&
    quantity < availableStock
  const discounted = effectivePriceMinor < priceMinor
  const discountPercent = discounted
    ? Math.round(((priceMinor - effectivePriceMinor) / priceMinor) * 100)
    : 0
  const status = stockStatus(stock)

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={`group flex min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md ${compact ? "items-center gap-3 p-3 sm:gap-4" : "flex-col"}`}
    >
      <div
        className={`relative overflow-hidden bg-[radial-gradient(ellipse_at_center,#FFFFFF_25%,#F3FAF6_60%,#E5F3EB_100%)] ${compact ? "size-20 shrink-0 rounded-lg sm:size-28" : "h-48 sm:h-52 lg:h-48"}`}
      >
        <Image
          unoptimized
          fill
          src={product.imageUrl}
          alt={product.name}
          className="object-contain p-3 mix-blend-multiply transition-transform duration-300 motion-safe:group-hover:scale-105"
        />
        {discounted && (
          <span className="absolute top-2 left-2 rounded bg-[#C6EF65] px-2 py-1 text-[11px] font-semibold text-[#16351F]">
            {discountPercent}% OFF
          </span>
        )}
      </div>

      <div
        className={
          compact
            ? "flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2"
            : "flex flex-1 flex-col p-3.5"
        }
      >
        {compact ? (
          <div className="w-full">
            <p className="truncate text-xs text-muted-foreground">
              {product.storeName} · {product.unit}
            </p>
            <Link
              href={`/products/${product._id}`}
              className="mt-1 line-clamp-2 text-sm leading-5 font-semibold wrap-anywhere hover:underline sm:text-base"
            >
              {product.name}
            </Link>
          </div>
        ) : (
          <>
            <p className="truncate text-[11px] font-medium tracking-wide text-secondary uppercase dark:text-primary">
              {product.categoryName}
            </p>
            <h2 className="mt-1 line-clamp-2 text-base leading-5 font-medium wrap-anywhere">
              {product.name}
            </h2>
            <p className="mt-1 mb-3 truncate text-xs text-muted-foreground">
              {product.storeName} · {product.unit}
            </p>
          </>
        )}

        <div
          className={
            compact
              ? "mr-auto"
              : "mt-auto flex items-center justify-between gap-2 border-t pt-2"
          }
        >
          <div className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
            <span className="text-lg font-medium">
              {currency.format(effectivePriceMinor / 100)}
            </span>
            {discounted && (
              <del className="text-xs text-muted-foreground">
                {currency.format(priceMinor / 100)}
              </del>
            )}
          </div>
          <span
            className={`flex shrink-0 items-center gap-1 text-xs ${status.color}`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {status.label}
          </span>
        </div>

        <div
          className={
            compact
              ? "grid w-full min-[430px]:w-28"
              : offer
                ? "mt-2 grid"
                : "mt-2 grid grid-cols-2 gap-1.5"
          }
        >
          {!compact && (
            <Link
              href={`/products/${product._id}`}
              className={buttonVariants({
                variant: offer ? "default" : "outline",
                className: `h-9 text-xs ${actionLinkHover}`,
              })}
            >
              {offer ? (
                <>
                  Shop Now <ArrowRight aria-hidden="true" />
                </>
              ) : (
                "View Details"
              )}
            </Link>
          )}
          {offer ? null : isCustomer && cartItem && quantity > 0 ? (
            <div
              role="group"
              aria-label={`Cart quantity for ${product.name}`}
              className="flex h-9 min-w-0 items-center justify-between rounded-lg border border-primary bg-primary text-primary-foreground"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={controlsDisabled}
                aria-label={`Decrease quantity of ${product.name}`}
                className={`h-full shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:hover:bg-primary-foreground/10 ${actionButtonHover}`}
                onClick={() => {
                  if (
                    quantity === 1 ||
                    !cartItem.isAvailable ||
                    availableStock <= 0
                  ) {
                    void removeCartItem(product._id)
                  } else {
                    void updateCartItem(
                      product._id,
                      Math.max(1, Math.min(quantity - 1, availableStock))
                    )
                  }
                }}
              >
                <Minus className="size-3.5" />
              </Button>

              <span
                aria-live="polite"
                className="min-w-0 text-xs font-semibold tabular-nums"
              >
                {quantity}
              </span>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!canIncrease}
                aria-label={`Increase quantity of ${product.name}`}
                className={`h-full shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:hover:bg-primary-foreground/10 ${actionButtonHover}`}
                onClick={() => void updateCartItem(product._id, quantity + 1)}
              >
                <Plus className="size-3.5" />
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              aria-label={canAdd ? `Add to cart: ${product.name}` : undefined}
              disabled={!canAdd}
              onClick={() => void addToCart(product._id, 1, product.name)}
              className={
                stock > 0
                  ? `h-9 text-xs ${actionButtonHover}`
                  : `h-9 bg-muted text-xs text-muted-foreground ${actionButtonHover}`
              }
            >
              {stock <= 0 ? (
                "Sold out"
              ) : isAdding ? (
                "Adding..."
              ) : (
                <>
                  <Plus className="size-3.5" />{" "}
                  {compact ? "Add to Cart" : "Add"}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card motion-safe:animate-pulse">
      <div className="h-48 w-full bg-muted sm:h-52 lg:h-48" />

      <div className="space-y-3 p-3.5">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-5 w-4/5 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />

        <div className="flex justify-between border-t pt-3">
          <div className="h-5 w-20 rounded bg-muted" />
          <div className="h-4 w-16 rounded bg-muted" />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-9 rounded-md bg-muted" />
          <div className="h-9 rounded-md bg-muted" />
        </div>
      </div>
    </div>
  )
}
