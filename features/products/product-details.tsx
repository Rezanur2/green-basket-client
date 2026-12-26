"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ChevronRight,
  MapPin,
  Minus,
  PackageX,
  Phone,
  Plus,
  RefreshCw,
  ShoppingCart,
  Store,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { ProductCard, type ShopProduct } from "@/components/shared/product-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCart } from "@/features/cart/cart-context"
import { authClient } from "@/lib/auth-client"

interface ProductStoreSummary {
  id: string
  name: string
  logoUrl: string
  address: string
  phone: string
}

interface ProductDetailsData {
  id: string
  storeId: string
  categoryId: string
  name: string
  description: string
  unit: string
  imageUrl: string
  additionalImages: string[]
  priceMinor: number
  discountPriceMinor: number | null
  effectivePriceMinor: number
  stock: number
  availability: "OUT_OF_STOCK" | "LOW_STOCK" | "AVAILABLE"
  categoryName: string
  storeName: string
  store: ProductStoreSummary
}

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

function stockMeta(stock: number) {
  if (stock <= 0) {
    return { label: "Out of stock", color: "text-destructive" }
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

function ProductDetailsSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading product details</span>
      <div className="h-4 w-56 rounded bg-muted" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <div className="space-y-3">
          <div className="aspect-square rounded-2xl border bg-muted sm:aspect-4/3" />
          <div className="grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="aspect-square rounded-xl bg-muted" />
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border bg-card p-6">
          <div className="flex justify-between">
            <div className="h-6 w-36 rounded-full bg-muted" />
            <div className="h-5 w-28 rounded bg-muted" />
          </div>
          <div className="h-3 w-24 rounded bg-muted" />
          <div className="h-8 w-3/4 rounded bg-muted" />
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="h-9 w-44 rounded bg-muted" />
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-5/6 rounded bg-muted" />
          </div>
          <div className="h-11 w-full rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  )
}

export function ProductDetails({ productId }: { productId: string }) {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const { data: session, isPending } = authClient.useSession()
  const { addToCart, addingProductId } = useCart()

  const [product, setProduct] = useState<ProductDetailsData | null>(null)
  const [relatedProducts, setRelatedProducts] = useState<ShopProduct[]>([])
  const [selectedImage, setSelectedImage] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)

  const loginPath = `/login?next=${encodeURIComponent(`/products/${productId}`)}`

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace(loginPath)
    }
  }, [isPending, session?.user, router, loginPath])

  useEffect(() => {
    if (isPending || !session?.user) return

    let ignore = false

    async function loadProduct() {
      setLoading(true)
      setError("")
      setNotFound(false)
      setRelatedProducts([])

      try {
        const res = await fetch(
          `/api/v1/products/${encodeURIComponent(productId)}`,
          {
            credentials: "include",
            cache: "no-store",
          },
        )

        if (res.status === 401) {
          if (!ignore) router.replace(loginPath)
          return
        }

        if (res.status === 400 || res.status === 404) {
          if (!ignore) {
            setProduct(null)
            setNotFound(true)
          }
          return
        }

        if (!res.ok) {
          const errorBody = (await res.json().catch(() => ({}))) as {
            message?: string
          }
          if (!ignore) {
            setError(
              errorBody.message ||
                "Failed to load product details. Please try again.",
            )
          }
          return
        }

        const body = (await res.json()) as { data?: ProductDetailsData }
        const loaded = body.data
        if (!loaded) {
          if (!ignore) setNotFound(true)
          return
        }

        if (!ignore) {
          setProduct(loaded)
          setSelectedImage(loaded.imageUrl)
          setQuantity(loaded.stock > 0 ? 1 : 0)
        }

        try {
          const relatedRes = await fetch(
            `/api/v1/products?categoryId=${encodeURIComponent(loaded.categoryId)}&sort=featured`,
            { cache: "no-store" },
          )
          if (relatedRes.ok) {
            const relatedBody = (await relatedRes.json()) as {
              data?: ShopProduct[]
            }
            const items = Array.isArray(relatedBody.data)
              ? relatedBody.data
                  .filter((item) => item._id !== loaded.id)
                  .slice(0, 4)
              : []
            if (!ignore) setRelatedProducts(items)
          }
        } catch {
          // Keep main product details visible if related products fail to load.
        }
      } catch {
        if (!ignore) {
          setError("Unable to reach the server. Please try again.")
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    void loadProduct()
    return () => {
      ignore = true
    }
  }, [isPending, session?.user, productId, reloadTick, router, loginPath])

  if (isPending || !session?.user || loading) {
    return <ProductDetailsSkeleton />
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
          <PackageX className="size-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This product may have been removed or is currently unavailable.
        </p>
        <Link
          href="/shop"
          className={buttonVariants({ className: "mt-6 h-10 px-5" })}
        >
          Back to Shop
        </Link>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div
        role="alert"
        className="mx-auto my-12 w-full max-w-xl rounded-xl border border-border bg-card p-8 text-center"
      >
        <AlertCircle
          className="mx-auto size-8 text-destructive"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-medium text-foreground">
          {error || "Unable to load product details."}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="gap-1.5"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
          <Link href="/shop" className={buttonVariants({ variant: "ghost" })}>
            Back to Shop
          </Link>
        </div>
      </div>
    )
  }

  const images = [product.imageUrl, ...(product.additionalImages ?? [])].filter(
    Boolean,
  )
  const activeImage = images.includes(selectedImage)
    ? selectedImage
    : product.imageUrl
  const discounted = product.effectivePriceMinor < product.priceMinor
  const savingsMinor = product.priceMinor - product.effectivePriceMinor
  const discountPercent = discounted
    ? Math.round((savingsMinor / product.priceMinor) * 100)
    : 0
  const status = stockMeta(product.stock)
  const isCustomer = session.user.role === "CUSTOMER"
  const outOfStock = product.stock <= 0
  const isAdding = addingProductId === product.id
  const totalMinor = product.effectivePriceMinor * Math.max(1, quantity)

  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
        >
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <Link href="/shop" className="hover:text-foreground">
            Shop
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <Link
            href={`/shop?categoryId=${encodeURIComponent(product.categoryId)}`}
            className="hover:text-foreground"
          >
            {product.categoryName}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium text-foreground">
            {product.name}
          </span>
        </nav>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]"
        >
          <div className="min-w-0">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-[radial-gradient(ellipse_at_center,#FFFFFF_15%,#F3FAF6_48%,#E5F3EB_78%,#D2EADB_100%)] shadow-xs sm:aspect-4/3">
              <Image
                unoptimized
                fill
                src={activeImage}
                alt={product.name}
                className="object-contain p-4 mix-blend-multiply"
              />
              {discounted && (
                <span className="absolute top-3 left-3 rounded bg-[#C6EF65] px-2.5 py-1 text-xs font-semibold text-[#16351F]">
                  {discountPercent}% OFF
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {images.map((image, index) => {
                  const isSelected = image === activeImage
                  return (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      aria-label={`View image ${index + 1} of ${product.name}`}
                      aria-pressed={isSelected}
                      className={`relative aspect-square overflow-hidden rounded-xl border bg-white transition-all ${
                        isSelected
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border opacity-80 hover:opacity-100"
                      }`}
                    >
                      <Image
                        unoptimized
                        fill
                        src={image}
                        alt={`${product.name} thumbnail ${index + 1}`}
                        className="object-contain p-1.5"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <section className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/shop?storeId=${encodeURIComponent(product.storeId)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-secondary hover:bg-primary/15 dark:text-primary"
              >
                <Store className="size-3.5" aria-hidden="true" />
                {product.store.name}
              </Link>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${status.color}`}
              >
                <span className="size-2 rounded-full bg-current" />
                {status.label}
              </span>
            </div>

            <p className="mt-4 text-xs font-semibold tracking-wide text-secondary uppercase dark:text-primary">
              {product.categoryName}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Unit: {product.unit}
            </p>

            <div className="mt-5 flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-3xl font-semibold text-foreground">
                {currency.format(product.effectivePriceMinor / 100)}
              </span>
              {discounted && (
                <>
                  <del className="text-base text-muted-foreground">
                    {currency.format(product.priceMinor / 100)}
                  </del>
                  <span className="rounded bg-[#C6EF65] px-2 py-0.5 text-xs font-semibold text-[#16351F]">
                    Save {currency.format(savingsMinor / 100)} ({discountPercent}
                    % OFF)
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            <div className="mt-6 space-y-4 border-t border-border pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground">
                    Quantity
                  </span>
                  <div className="inline-flex items-center rounded-lg border border-border bg-background">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Decrease quantity"
                      disabled={outOfStock || quantity <= 1}
                      onClick={() =>
                        setQuantity((prev) => Math.max(1, prev - 1))
                      }
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <span
                      aria-live="polite"
                      className="min-w-10 text-center text-sm font-medium tabular-nums"
                    >
                      {outOfStock ? 0 : quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Increase quantity"
                      disabled={outOfStock || quantity >= product.stock}
                      onClick={() =>
                        setQuantity((prev) =>
                          Math.min(product.stock, prev + 1),
                        )
                      }
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {!outOfStock && (
                  <p className="text-sm text-muted-foreground tabular-nums">
                    Total:{" "}
                    <span className="font-semibold text-foreground">
                      {currency.format(totalMinor / 100)}
                    </span>
                  </p>
                )}
              </div>

              <Button
                type="button"
                disabled={outOfStock || !isCustomer || isAdding}
                onClick={() => void addToCart(product.id, quantity, product.name)}
                className="h-11 w-full gap-2 text-sm font-semibold"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                {outOfStock
                  ? "Out of Stock"
                  : isAdding
                    ? "Adding..."
                    : `Add to Cart — ${currency.format(totalMinor / 100)}`}
              </Button>

              {(outOfStock || !isCustomer) && (
                <p className="text-xs text-muted-foreground">
                  {outOfStock
                    ? "This item is currently out of stock."
                    : "Only customer accounts can add items to the cart."}
                </p>
              )}
            </div>

            <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center gap-3">
                {product.store.logoUrl ? (
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border bg-white">
                    <Image
                      unoptimized
                      fill
                      src={product.store.logoUrl}
                      alt={product.store.name}
                      className="object-contain p-1"
                    />
                  </div>
                ) : (
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-secondary dark:text-primary">
                    <Store className="size-5" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {product.store.name}
                  </p>
                  {product.store.address && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{product.store.address}</span>
                    </p>
                  )}
                  {product.store.phone && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{product.store.phone}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </motion.div>
      </div>

      {relatedProducts.length > 0 && (
        <section
          aria-label="Related products"
          className="border-t border-border bg-muted/30"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  More in {product.categoryName}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Other available items from the same category.
                </p>
              </div>
              <Link
                href={`/shop?categoryId=${encodeURIComponent(product.categoryId)}`}
                className="text-sm font-medium text-secondary hover:underline dark:text-primary"
              >
                View all
              </Link>
            </div>

            <div className="mt-6 grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
