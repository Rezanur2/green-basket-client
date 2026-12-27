"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { ArrowRight, ShoppingBasket } from "lucide-react"
import {
  ProductCard,
  ProductCardSkeleton,
  type ShopProduct,
} from "@/components/shared/product-card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { HomeReveal } from "./home-reveal"
import { HomeSection } from "./home-section"

type CatalogProduct = ShopProduct & {
  categoryId: string
  storeId: string
  storeLogoUrl?: string
}

interface ActiveCategory {
  id: string
  name: string
  slug: string
  imageUrl?: string
}

const categoryFallbacks: Record<string, string> = {
  beverages: "/images/hero/KitchenSpread.png",
  "cooking-essentials": "/images/hero/RusticPantryStaples.png",
}

const productGrid =
  "grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
const categoryGrid = "grid auto-rows-fr grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"

function CategoryCover({ slug, imageUrl }: ActiveCategory) {
  const [failed, setFailed] = useState(false)
  const src = imageUrl || categoryFallbacks[slug]

  return (
    <div className="relative grid aspect-5/3 place-items-center overflow-hidden bg-white">
      {src && !failed ? (
        <Image
          src={src}
          fill
          unoptimized={!!imageUrl}
          sizes="(min-width: 1024px) 25vw, 50vw"
          alt=""
          onError={() => setFailed(true)}
          className="object-contain p-3 motion-safe:transition-transform motion-safe:group-hover:scale-105"
        />
      ) : (
        <ShoppingBasket className="size-10 text-muted-foreground" aria-hidden="true" />
      )}
    </div>
  )
}

async function fetchJsonData<T>(
  path: string,
  signal: AbortSignal
): Promise<T[]> {
  const response = await fetch(path, { cache: "no-store", signal })
  if (!response.ok) throw new Error("Catalog unavailable")
  const body = await response.json()
  if (!body?.success || !Array.isArray(body.data))
    throw new Error("Invalid catalog")
  return body.data
}

export function HomeCatalog({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<ActiveCategory[] | null>(null)
  const [featured, setFeatured] = useState<CatalogProduct[] | null>(null)
  const [offers, setOffers] = useState<CatalogProduct[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const pendingAnchor = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadHomeSections() {
      const [activeCategories, featuredProducts, offerProducts] =
        await Promise.all([
          fetchJsonData<ActiveCategory>(
            "/api/v1/categories",
            signal
          ),
          fetchJsonData<CatalogProduct>(
            "/api/v1/products?sort=featured&limit=8",
            signal
          ),
          fetchJsonData<CatalogProduct>(
            "/api/v1/products?offers=true&limit=4",
            signal
          ),
        ])

      const coverMap = new Map<string, string>()
      for (const product of [...featuredProducts, ...offerProducts]) {
        if (!coverMap.has(product.categoryId) || product.stock > 0) {
          coverMap.set(product.categoryId, product.imageUrl)
        }
      }

      const topCategories = activeCategories.slice(0, 4)
      const missingCovers = topCategories.filter(
        (category) => !coverMap.has(category.id)
      )

      if (missingCovers.length > 0) {
        const extraCovers = await Promise.all(
          missingCovers.map(async (category) => {
            try {
              const items = await fetchJsonData<CatalogProduct>(
                `/api/v1/products?categoryId=${category.id}&limit=1`,
                signal
              )
              return [category.id, items[0]?.imageUrl] as const
            } catch {
              return [category.id, undefined] as const
            }
          })
        )
        for (const [id, imageUrl] of extraCovers) {
          if (imageUrl) coverMap.set(id, imageUrl)
        }
      }

      if (!signal.aborted) {
        // Only preserve an anchor that is still aligned before the grids resize.
        const { hash } = window.location
        const target = hash && document.getElementById(hash.slice(1))
        if (target) {
          const margin = parseFloat(getComputedStyle(target).scrollMarginTop)
          if (Math.abs(target.getBoundingClientRect().top - margin) <= 1) {
            pendingAnchor.current = target
          }
        }

        setCategories(
          topCategories.map((category) => ({
            ...category,
            imageUrl: coverMap.get(category.id),
          }))
        )
        setFeatured(featuredProducts.slice(0, 8))
        setOffers(offerProducts.slice(0, 4))
      }
    }

    loadHomeSections().catch(() => {
      if (!signal.aborted) setFailed(true)
    })

    return () => controller.abort()
  }, [attempt])

  useLayoutEffect(() => {
    const target = pendingAnchor.current
    pendingAnchor.current = null
    if (target?.isConnected && target.id === window.location.hash.slice(1)) {
      target.scrollIntoView({ behavior: "instant" })
    }
  }, [featured])

  const available = featured?.filter((product) => product.stock > 0) ?? []
  const stores = new Map<
    string,
    { name: string; logoUrl?: string; categories: Set<string> }
  >()
  for (const product of available) {
    const store = stores.get(product.storeId) ?? {
      name: product.storeName,
      logoUrl: product.storeLogoUrl,
      categories: new Set<string>(),
    }
    store.categories.add(product.categoryName)
    stores.set(product.storeId, store)
  }

  const catalogError = (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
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

  function productList(items: CatalogProduct[] | null, offer: boolean) {
    if (failed) return null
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
        {items.map((product, index) => (
          <HomeReveal
            key={product._id}
            index={index}
            className="flex flex-col *:flex-1"
          >
            <ProductCard product={product} offer={offer} />
          </HomeReveal>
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
          catalogError
        ) : !categories ? (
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
            No categories are available yet.
          </p>
        ) : (
          <div className={categoryGrid}>
            {categories.map((category, index) => (
              <HomeReveal
                key={category.id}
                index={index}
                className="flex flex-col *:flex-1"
              >
                <Link
                  href={`/shop?categoryId=${category.id}`}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <CategoryCover {...category} />
                  <div className="flex flex-1 items-center justify-between gap-2 bg-primary/5 p-3 text-sm font-semibold wrap-anywhere sm:p-4 sm:text-base">
                    {category.name}
                    <ArrowRight
                      className="size-4 shrink-0 text-secondary motion-safe:transition-transform motion-safe:group-hover:translate-x-1 dark:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </HomeReveal>
            ))}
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
      {children}
      <HomeSection
        id="everyday-essentials"
        title="Everyday Essentials"
        className="bg-muted/60"
        link={{ href: "/shop", label: "Browse groceries" }}
      >
        {failed ? null : !featured ? (
          <div
            className="h-48 rounded-xl bg-muted motion-safe:animate-pulse"
            aria-busy="true"
          />
        ) : available.length ? (
          <div className="grid auto-rows-fr gap-4 lg:grid-cols-2">
            {available.slice(-4).map((product, index) => (
              <HomeReveal
                key={product._id}
                index={index}
                className="flex flex-col *:flex-1"
              >
                <ProductCard product={product} compact />
              </HomeReveal>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No essentials are in stock right now.
          </p>
        )}
      </HomeSection>
      <HomeSection
        id="featured-stores"
        title="Featured Local Stores"
        className="bg-[#E8F4E7] dark:bg-muted/50"
      >
        {failed ? null : !featured ? (
          <div
            className="h-36 rounded-xl bg-card motion-safe:animate-pulse"
            aria-busy="true"
          />
        ) : stores.size ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from(stores.entries())
              .slice(0, 3)
              .map(([id, store], index) => (
                <HomeReveal
                  key={id}
                  index={index}
                  className="flex flex-col *:flex-1"
                >
                  <Link
                    href={`/shop?storeId=${id}`}
                    className="group flex min-w-0 flex-col rounded-xl border bg-card p-5 shadow-xs transition-[box-shadow,transform,translate] hover:shadow-md motion-safe:hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10" aria-hidden="true">
                        <AvatarImage src={store.logoUrl || undefined} alt="" />
                        <AvatarFallback className="bg-secondary text-sm text-accent">
                          {store.name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((word) => word[0])
                            .join("")
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <h3 className="font-display text-xl font-semibold wrap-anywhere">
                        {store.name}
                      </h3>
                    </div>
                    <p className="mt-3 mb-5 text-sm wrap-anywhere text-muted-foreground">
                      {Array.from(store.categories).join(" · ")}
                    </p>
                    <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-secondary dark:text-primary">
                      Visit store
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                      />
                    </span>
                  </Link>
                </HomeReveal>
              ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No featured stores are available right now.
          </p>
        )}
      </HomeSection>
    </>
  )
}
