"use client"

import { useEffect, useState } from "react"
import { AlertCircle, PackageOpen, RefreshCw, Search } from "lucide-react"
import { ProductCard, type ShopProduct } from "@/components/shared/product-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ProductFilters } from "./product-filters"

interface ProductsResponse {
  success?: boolean
  data?: ShopProduct[]
  meta?: {
    total?: number
  }
}

const gridClass = "mt-5 grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3"

export function ShopCatalog() {
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const hasLoaded = total !== null
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [storeId, setStoreId] = useState("")
  const [reloadTick, setReloadTick] = useState(0)

  function resetFilters() {
    setSearchInput("")
    setDebouncedSearch("")
    setCategoryId("")
    setStoreId("")
  }

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === debouncedSearch) return

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  useEffect(() => {
    let ignore = false

    async function loadProducts() {
      setLoading(true)
      setError("")

      const params = new URLSearchParams()
      if (debouncedSearch) {
        params.set("search", debouncedSearch)
      }
      if (categoryId) params.set("categoryId", categoryId)
      if (storeId) params.set("storeId", storeId)
      const queryString = params.toString()
      const url = queryString
        ? `/api/v1/products?${queryString}`
        : "/api/v1/products"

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

        if (!ignore) {
          setProducts(nextProducts)
          setTotal(count)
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
  }, [debouncedSearch, categoryId, storeId, reloadTick])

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
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <ProductFilters
          categoryId={categoryId}
          storeId={storeId}
          onCategoryChange={setCategoryId}
          onStoreChange={setStoreId}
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
            <div className="flex items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 shadow-xs">
              <p className="text-[13px] font-medium text-muted-foreground">
                {loading ? "Loading products..." : countLabel}
              </p>
            </div>
          )}

          {loading && !hasLoaded ? (
            <div role="status" className={gridClass}>
              <span className="sr-only">Loading products</span>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-xl border bg-muted/50"
                />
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
                {categoryId || storeId
                  ? "Try a different category or store, or reset all filters."
                  : debouncedSearch
                    ? `No products matched "${debouncedSearch}". Try another keyword.`
                    : "Check back soon for fresh groceries."}
              </p>
            </div>
          )}

          {products.length > 0 && (
            <div
              className={`${gridClass} transition-opacity ${loading ? "opacity-60" : ""}`}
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
