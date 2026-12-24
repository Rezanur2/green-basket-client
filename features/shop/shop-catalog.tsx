"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, PackageOpen, RefreshCw, Search, Tag } from "lucide-react"
import {
  ProductCard,
  ProductCardSkeleton,
  type ShopProduct,
} from "@/components/shared/product-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProductFilters } from "./product-filters"
import {
  PRICE_RANGES,
  SORT_OPTIONS,
  buildShopUrl,
  readShopSearchParams,
} from "./shop-search"

interface ProductsResponse {
  success?: boolean
  data?: ShopProduct[]
  meta?: {
    total?: number
    offerCount?: number
  }
}

const gridClass = "mt-5 grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3"

export function ShopCatalog() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const {
    search,
    categoryId,
    storeId,
    priceRange,
    inStockOnly,
    onSaleOnly,
    sort,
  } = readShopSearchParams(searchParams)

  const [products, setProducts] = useState<ShopProduct[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [offerCount, setOfferCount] = useState(0)
  const hasLoaded = total !== null
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchInput, setSearchInput] = useState(search)
  const [pendingSearch, setPendingSearch] = useState<string | null>(null)
  const [prevUrlSearch, setPrevUrlSearch] = useState(search)
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  if (search !== prevUrlSearch) {
    setPrevUrlSearch(search)
    if (pendingSearch === null) {
      setSearchInput(search)
    } else if (search === pendingSearch) {
      setPendingSearch(null)
    }
  }

  function clearPendingSearch() {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current)
      searchTimerRef.current = null
    }
  }

  function updateUrl(updates: Record<string, string | boolean | undefined>) {
    const currentParams = new URLSearchParams(window.location.search)
    const nextUpdates = { ...updates }

    if (searchTimerRef.current) {
      clearPendingSearch()
      const trimmed = searchInput.trim()
      nextUpdates.search = trimmed
      setPendingSearch(trimmed === search ? null : trimmed)
    }

    const nextUrl = buildShopUrl(pathname, currentParams, nextUpdates)
    router.push(nextUrl, { scroll: false })
  }

  function resetFilters() {
    clearPendingSearch()
    setPendingSearch(null)
    setSearchInput("")
    router.push(pathname, { scroll: false })
  }

  function handleSearchChange(value: string) {
    setSearchInput(value)
    clearPendingSearch()

    const trimmed = value.trim()
    if (trimmed === search) {
      setPendingSearch(null)
      return
    }

    setPendingSearch(trimmed)
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null
      const currentParams = new URLSearchParams(window.location.search)
      const nextUrl = buildShopUrl(pathname, currentParams, {
        search: trimmed,
      })
      router.replace(nextUrl, { scroll: false })
    }, 300)
  }

  useEffect(() => {
    function handlePopState() {
      clearPendingSearch()
      setPendingSearch(null)
      const { search: urlSearch } = readShopSearchParams(
        new URLSearchParams(window.location.search),
      )
      setSearchInput(urlSearch)
    }

    window.addEventListener("popstate", handlePopState)

    return () => {
      clearPendingSearch()
      window.removeEventListener("popstate", handlePopState)
    }
  }, [])

  useEffect(() => {
    let ignore = false

    async function loadProducts() {
      setLoading(true)
      setError("")

      const params = new URLSearchParams()
      if (search) {
        params.set("search", search)
      }
      if (categoryId) params.set("categoryId", categoryId)
      if (storeId) params.set("storeId", storeId)
      const selectedPrice = PRICE_RANGES.find((range) => range.id === priceRange)
      if (selectedPrice?.minPriceMinor !== undefined) {
        params.set("minPriceMinor", String(selectedPrice.minPriceMinor))
      }
      if (selectedPrice?.maxPriceMinor !== undefined) {
        params.set("maxPriceMinor", String(selectedPrice.maxPriceMinor))
      }
      if (inStockOnly) params.set("inStock", "true")
      if (onSaleOnly) params.set("offers", "true")
      params.set("sort", sort)
      const url = `/api/v1/products?${params}`

      try {
        const res = await fetch(url)

        if (!res.ok) {
          if (!ignore) {
            setError("Failed to load products. Please try again.")
          }
          return
        }

        const body = (await res.json()) as ProductsResponse
        const nextProducts = Array.isArray(body.data) ? body.data : []
        const count = typeof body.meta?.total === "number" ? body.meta.total : 0
        const offers =
          typeof body.meta?.offerCount === "number" ? body.meta.offerCount : 0

        if (!ignore) {
          setProducts(nextProducts)
          setTotal(count)
          setOfferCount(offers)
        }
      } catch {
        if (!ignore) {
          setError("Unable to reach the server. Please try again.")
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    void loadProducts()
    return () => {
      ignore = true
    }
  }, [
    search,
    categoryId,
    priceRange,
    storeId,
    inStockOnly,
    onSaleOnly,
    sort,
    reloadTick,
  ])

  const countLabel =
    total === 1 ? "1 product found" : `${total ?? 0} products found`

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Shop fresh groceries
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Browse fresh produce, pantry staples, and everyday essentials from
            local stores.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search tomatoes, rice, honey..."
            className="h-10 pl-9"
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
          />
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <ProductFilters
          categoryId={categoryId}
          priceRange={priceRange}
          storeId={storeId}
          inStockOnly={inStockOnly}
          onSaleOnly={onSaleOnly}
          onCategoryChange={(id) => updateUrl({ categoryId: id })}
          onPriceRangeChange={(id) => updateUrl({ priceRange: id })}
          onStoreChange={(id) => updateUrl({ storeId: id })}
          onInStockChange={(checked) => updateUrl({ inStock: checked })}
          onSaleChange={(checked) => updateUrl({ offers: checked })}
          onReset={resetFilters}
        />
        <section aria-label="Products" className="min-w-0">
          {error && hasLoaded && (
            <div role="alert" className="flex items-center gap-2 text-sm">
              <AlertCircle
                className="size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <p>
                {error} {products.length > 0 && "Showing previous results."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadTick((prev) => prev + 1)}
                className="ml-auto gap-1.5"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {!error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 shadow-xs">
              <p className="text-[13px] font-medium text-muted-foreground">
                {loading ? "Loading products..." : countLabel}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={onSaleOnly}
                  onClick={() => updateUrl({ offers: !onSaleOnly })}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                    onSaleOnly
                      ? "border-primary bg-primary/15 text-secondary dark:text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <Tag className="size-3.5" aria-hidden="true" />
                  On Sale {loading ? "(...)" : `(${offerCount})`}
                </button>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Sort by</span>
                  <Select
                    value={sort}
                    onValueChange={(value) => {
                      if (value) updateUrl({ sort: value })
                    }}
                  >
                    <SelectTrigger
                      aria-label="Sort products"
                      className="h-8 w-40 text-xs"
                    >
                      <SelectValue>
                        {SORT_OPTIONS.find((option) => option.value === sort)
                          ?.label ?? "Featured"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent align="end" alignItemWithTrigger={false}>
                      {SORT_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-xs"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div role="status" className={gridClass}>
              <span className="sr-only">Loading products</span>
              {Array.from({ length: 6 }, (_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : error && !hasLoaded ? (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-border bg-card p-8 text-center"
            >
              <AlertCircle
                className="mx-auto size-8 text-destructive"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-foreground">
                {error}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadTick((prev) => prev + 1)}
                className="mt-4 gap-1.5"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : null}

          {!loading && !error && products.length === 0 && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-border bg-card px-5 py-12 text-center"
            >
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
                <PackageOpen className="size-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-foreground">
                No products found
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {categoryId || storeId || priceRange || inStockOnly || onSaleOnly
                  ? "Try adjusting your filters or reset all filters."
                  : search
                    ? `No products matched "${search}". Try another keyword.`
                    : "Check back soon for fresh groceries."}
              </p>
            </div>
          )}

          {!loading && products.length > 0 && (
            <div
              className={gridClass}
            >
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
