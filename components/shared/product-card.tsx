"use client"

import Image from "next/image"
import { Plus } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Button } from "@/components/ui/button"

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

function stockStatus(stock: number) {
  if (stock <= 0) return { label: "Out of stock", color: "text-destructive" }
  if (stock <= 5) {
    return { label: "Low stock", color: "text-amber-700 dark:text-amber-400" }
  }
  return { label: "In stock", color: "text-secondary dark:text-primary" }
}

export function ProductCard({ product }: { product: ShopProduct }) {
  const reduceMotion = useReducedMotion()
  const { priceMinor, effectivePriceMinor, stock } = product
  const discounted = effectivePriceMinor < priceMinor
  const discountPercent = discounted
    ? Math.round(((priceMinor - effectivePriceMinor) / priceMinor) * 100)
    : 0
  const status = stockStatus(stock)

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-4/3 bg-white">
        <Image
          unoptimized
          fill
          src={product.imageUrl}
          alt={product.name}
          className="object-contain"
        />
        {discounted && (
          <span className="absolute top-2 left-2 rounded bg-[#C6EF65] px-2 py-1 text-[11px] font-semibold text-[#16351F]">
            {discountPercent}% OFF
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-[11px] font-medium tracking-wide text-secondary uppercase dark:text-primary">
          {product.categoryName}
        </p>
        <h2 className="mt-1 line-clamp-2 text-base leading-5 font-medium wrap-anywhere">
          {product.name}
        </h2>
        <p className="mt-1 mb-3 truncate text-xs text-muted-foreground">
          {product.storeName} · {product.unit}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-2">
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

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant="outline"
            disabled
            className="h-9 bg-card text-xs disabled:opacity-100"
          >
            View Details
          </Button>
          <Button
            type="button"
            disabled
            className={
              stock > 0
                ? "h-9 text-xs disabled:opacity-100"
                : "h-9 bg-muted text-xs text-muted-foreground"
            }
          >
            {stock > 0 ? (
              <>
                <Plus className="size-3.5" /> Add
              </>
            ) : (
              "Sold out"
            )}
          </Button>
        </div>
      </div>
    </motion.article>
  )
}
