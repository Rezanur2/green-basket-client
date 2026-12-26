"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight } from "lucide-react"
import {
  ProductCard,
  ProductCardSkeleton,
  type ShopProduct,
} from "@/components/shared/product-card"
import { Button } from "@/components/ui/button"
import { HomeSection } from "./home-section"

type CatalogProduct = ShopProduct & { categoryId: string }
const productGrid =
  "grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 motion-safe:[&_article_:is(button,a)]:transition-transform motion-safe:[&_article_:is(button,a):hover]:-translate-y-0.5"
const categoryGrid = "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"

async function loadCatalog(signal: AbortSignal): Promise<CatalogProduct[]> {
  const response = await fetch("/api/v1/products?sort=featured", {
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw new Error("Catalog unavailable")
  const body = await response.json()
  if (!body?.success || !Array.isArray(body.data))
    throw new Error("Invalid catalog")
  return body.data
}

export function HomeCatalog() {
  const [products, setProducts] = useState<CatalogProduct[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    loadCatalog(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProducts(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [attempt])

  const categoryCovers = new Map<string, CatalogProduct>()
  for (const product of products ?? []) {
    if (!categoryCovers.has(product.categoryId) || product.stock > 0) {
      categoryCovers.set(product.categoryId, product)
    }
  }
  const categories = Array.from(categoryCovers.values())
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName))
    .slice(0, 4)

  const featured = products?.slice(0, 8)
  const offers = products
    ?.filter((product) => product.effectivePriceMinor < product.priceMinor)
    .slice(0, 4)

  const error = (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <p>We couldn’t load the catalog.</p>
      <Button
        variant="outline"
        onClick={() => {
          setFailed(false)
          setAttempt((value) => value + 1)
        }}
      >
        Retry
      </Button>
    </div>
  )

  function productList(items: CatalogProduct[] | undefined, offer: boolean) {
    if (failed) return error
    if (!items)
      return (
        <div className={productGrid} aria-busy="true">
          {Array.from({ length: offer ? 4 : 8 }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      )
    if (!items.length)
      return (
        <p className="text-sm text-muted-foreground">
          {offer
            ? "There are no active offers right now."
            : "No featured products are available right now."}
        </p>
      )
    return (
      <div className={productGrid}>
        {items.map((product) => (
          <ProductCard key={product._id} product={product} offer={offer} />
        ))}
      </div>
    )
  }

  return (
    <>
      <HomeSection
        id="categories"
        title="Shop by Category"
        link={{ href: "/shop", label: "Browse all categories" }}
      >
        {failed ? (
          error
        ) : !products ? (
          <div className={categoryGrid} aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="aspect-square rounded-xl bg-muted motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : !categories.length ? (
          <p className="text-sm text-muted-foreground">
            No categories have products yet.
          </p>
        ) : (
          <div className={categoryGrid}>
            {categories.map(
              ({ categoryId, categoryName, imageUrl }) => (
                <Link
                  key={categoryId}
                  href={`/shop?categoryId=${categoryId}`}
                  className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-5/3 overflow-hidden bg-white">
                    <Image
                      src={imageUrl}
                      fill
                      unoptimized
                      alt=""
                      className="object-contain p-3 motion-safe:transition-transform motion-safe:group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 bg-primary/5 p-3 text-sm font-semibold wrap-anywhere sm:p-4 sm:text-base">
                    {categoryName}
                    <ArrowRight
                      className="size-4 shrink-0 text-secondary motion-safe:transition-transform motion-safe:group-hover:translate-x-1 dark:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              )
            )}
          </div>
        )}
      </HomeSection>
      <HomeSection
        id="featured-products"
        title="Featured Products"
        className="bg-[#E8F4E7] dark:bg-muted/50"
        link={{ href: "/shop", label: "View all products" }}
      >
        {productList(featured, false)}
      </HomeSection>
      <HomeSection
        id="special-offers"
        title="Special Offers"
        link={{ href: "/shop?offers=true", label: "View all offers" }}
      >
        {productList(offers, true)}
      </HomeSection>
    </>
  )
}
