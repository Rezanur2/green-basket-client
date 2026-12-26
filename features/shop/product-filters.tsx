"use client"

import { useEffect, useId, useState } from "react"
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

import { PRICE_RANGES, bdtInputToMinor } from "./shop-search"

interface Option {
  id: string
  name: string
}

interface ProductFiltersProps {
  categoryId: string
  priceRange: string
  minPriceMinor?: number
  maxPriceMinor?: number
  storeId: string
  inStockOnly: boolean
  onSaleOnly: boolean
  onCategoryChange: (id: string) => void
  onPriceRangeChange: (id: string) => void
  onCustomPriceChange: (minMinor?: number, maxMinor?: number) => void
  onStoreChange: (id: string) => void
  onInStockChange: (checked: boolean) => void
  onSaleChange: (checked: boolean) => void
  onReset: () => void
}

const OPTION_LIMIT = 2

function FilterGroup({
  title,
  options,
  value,
  onChange,
  expanded,
  onToggle,
}: {
  title: string
  options: Option[]
  value: string
  onChange: (id: string) => void
  expanded?: boolean
  onToggle?: () => void
}) {
  const group = useId()
  // The first option is always "All" and doesn't count toward the limit.
  const showAll = expanded ?? !onToggle
  const visibleOptions = showAll
    ? options
    : options.filter((option, index) => index <= OPTION_LIMIT || option.id === value)
  const Chevron = expanded ? ChevronUp : ChevronDown

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 w-full">
        <span className="flex items-center justify-between gap-1">
          <span className="text-sm font-semibold">{title}</span>
          {onToggle && (expanded || visibleOptions.length < options.length) && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={onToggle}
              className="flex shrink-0 items-center gap-1 py-1 text-xs font-medium text-secondary hover:underline max-lg:min-h-11 dark:text-primary"
            >
              {expanded ? "Show less" : "Show more"}
              <Chevron className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </span>
      </legend>
      {visibleOptions.map((option) => (
        <label
          key={option.id}
          className="flex cursor-pointer items-center gap-2 py-1 text-[13px] wrap-anywhere hover:text-primary max-lg:min-h-11"
        >
          <input
            type="radio"
            name={group}
            value={option.id}
            checked={value === option.id}
            onChange={() => onChange(option.id)}
            className="size-3.5 shrink-0 accent-primary"
          />
          {option.name}
        </label>
      ))}
    </fieldset>
  )
}

async function loadOptions(
  path: string,
  signal: AbortSignal
): Promise<Option[]> {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error("Unable to load filters.")
  const body = await response.json()
  if (!Array.isArray(body?.data)) throw new Error("Unable to load filters.")
  return body.data
}

export function ProductFilters({
  categoryId,
  priceRange,
  minPriceMinor,
  maxPriceMinor,
  storeId,
  inStockOnly,
  onSaleOnly,
  onCategoryChange,
  onPriceRangeChange,
  onCustomPriceChange,
  onStoreChange,
  onInStockChange,
  onSaleChange,
  onReset,
}: ProductFiltersProps) {
  const activeFilterCount = [
    categoryId,
    priceRange || minPriceMinor !== undefined || maxPriceMinor !== undefined,
    storeId,
    inStockOnly,
    onSaleOnly,
  ].filter(Boolean).length
  const [categories, setCategories] = useState<Option[]>([])
  const [stores, setStores] = useState<Option[]>([])
  const [categoriesExpanded, setCategoriesExpanded] = useState(false)
  const [storesExpanded, setStoresExpanded] = useState(false)
  const [minBdtInput, setMinBdtInput] = useState(
    minPriceMinor !== undefined ? String(minPriceMinor / 100) : ""
  )
  const [maxBdtInput, setMaxBdtInput] = useState(
    maxPriceMinor !== undefined ? String(maxPriceMinor / 100) : ""
  )
  const [prevMinMinor, setPrevMinMinor] = useState(minPriceMinor)
  const [prevMaxMinor, setPrevMaxMinor] = useState(maxPriceMinor)
  const [priceError, setPriceError] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  if (minPriceMinor !== prevMinMinor || maxPriceMinor !== prevMaxMinor) {
    setPrevMinMinor(minPriceMinor)
    setPrevMaxMinor(maxPriceMinor)
    setMinBdtInput(
      minPriceMinor !== undefined ? String(minPriceMinor / 100) : ""
    )
    setMaxBdtInput(
      maxPriceMinor !== undefined ? String(maxPriceMinor / 100) : ""
    )
    setPriceError("")
  }

  function applyCustomPrice(event: React.FormEvent) {
    event.preventDefault()
    const nextMin = bdtInputToMinor(minBdtInput)
    const nextMax = bdtInputToMinor(maxBdtInput)

    if (minBdtInput.trim() && nextMin === undefined) {
      setPriceError("Enter a valid minimum BDT price.")
      return
    }
    if (maxBdtInput.trim() && nextMax === undefined) {
      setPriceError("Enter a valid maximum BDT price.")
      return
    }
    if (nextMin !== undefined && nextMax !== undefined && nextMin > nextMax) {
      setPriceError("Min price cannot exceed max price.")
      return
    }

    setPriceError("")
    onCustomPriceChange(nextMin, nextMax)
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadFilters() {
      setLoading(true)
      setError(false)
      try {
        const [categories, stores] = await Promise.all([
          loadOptions("/api/v1/categories", signal),
          loadOptions("/api/v1/stores", signal),
        ])
        if (!signal.aborted) {
          setCategories(categories)
          setStores(stores)
        }
      } catch {
        if (!signal.aborted) setError(true)
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }

    void loadFilters()
    return () => controller.abort()
  }, [retry])

  const reset = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-xs text-secondary max-lg:min-h-11 dark:text-primary"
      onClick={() => {
        setCategoriesExpanded(false)
        setStoresExpanded(false)
        onReset()
      }}
    >
      Reset all
    </Button>
  )
  const groups = loading ? (
    <p role="status" className="py-4 text-muted-foreground">
      Loading filters...
    </p>
  ) : error ? (
    <div role="alert" className="space-y-2 py-4">
      <p>Unable to load filters.</p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setRetry((n) => n + 1)}
      >
        Retry
      </Button>
    </div>
  ) : (
    <div className="space-y-4 pt-4">
      <FilterGroup
        title="Category"
        options={[{ id: "", name: "All categories" }, ...categories]}
        value={categoryId}
        onChange={onCategoryChange}
        expanded={categoriesExpanded}
        onToggle={() => setCategoriesExpanded(!categoriesExpanded)}
      />
      <div className="border-t pt-4">
        <FilterGroup
          title="Price Range"
          options={PRICE_RANGES}
          value={priceRange}
          onChange={onPriceRangeChange}
        />
        <form onSubmit={applyCustomPrice} className="mt-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-label="Minimum price in BDT"
              placeholder="Min ৳"
              value={minBdtInput}
              onChange={(event) => setMinBdtInput(event.target.value)}
              className="h-8 px-2 text-xs"
            />
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-label="Maximum price in BDT"
              placeholder="Max ৳"
              value={maxBdtInput}
              onChange={(event) => setMaxBdtInput(event.target.value)}
              className="h-8 px-2 text-xs"
            />
          </div>
          {priceError && (
            <p role="alert" className="text-xs text-destructive">
              {priceError}
            </p>
          )}
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="h-8 w-full text-xs"
          >
            Apply price
          </Button>
        </form>
      </div>
      <div className="border-t pt-4">
        <FilterGroup
          title="Local Store"
          options={[{ id: "", name: "All stores" }, ...stores]}
          value={storeId}
          onChange={onStoreChange}
          expanded={storesExpanded}
          onToggle={() => setStoresExpanded(!storesExpanded)}
        />
      </div>
      <div className="border-t pt-4">
        <fieldset className="min-w-0">
          <legend className="mb-1 text-sm font-semibold">Availability</legend>
          <label className="flex cursor-pointer items-center gap-2 py-1 text-[13px] hover:text-primary max-lg:min-h-11">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(event) => onInStockChange(event.target.checked)}
              className="size-3.5 shrink-0 accent-primary"
            />
            In stock only
          </label>
          <label className="flex cursor-pointer items-center gap-2 py-1 text-[13px] hover:text-primary max-lg:min-h-11">
            <input
              type="checkbox"
              checked={onSaleOnly}
              onChange={(event) => onSaleChange(event.target.checked)}
              className="size-3.5 shrink-0 accent-primary"
            />
            On special offer
          </label>
        </fieldset>
      </div>
    </div>
  )

  return (
    <>
      <aside
        aria-label="Product filters"
        className="hidden rounded-xl border bg-card p-4 text-sm shadow-xs lg:block"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-sm font-semibold">Filters</h2>
          {reset}
        </div>
        {groups}
      </aside>
      <Sheet>
        <SheetTrigger
          render={<Button variant="outline" className="h-10 lg:hidden" />}
        >
          <SlidersHorizontal /> Filters
          {activeFilterCount > 0 && ` (${activeFilterCount})`}
        </SheetTrigger>
        <SheetContent className="text-sm">
          <div className="flex items-center justify-between border-b pr-9 pb-3">
            <SheetTitle className="text-sm font-semibold">Filters</SheetTitle>
            {reset}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{groups}</div>
          <SheetClose render={<Button className="mt-4 h-10" />}>
            View products
          </SheetClose>
        </SheetContent>
      </Sheet>
    </>
  )
}
