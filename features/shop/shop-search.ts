const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

interface PriceRangeOption {
  id: string
  name: string
  minPriceMinor?: number
  maxPriceMinor?: number
}

export const PRICE_RANGES: PriceRangeOption[] = [
  { id: "", name: "All prices" },
  { id: "under-100", name: "Under ৳100", maxPriceMinor: 9999 },
  {
    id: "100-499",
    name: "৳100 – ৳499.99",
    minPriceMinor: 10000,
    maxPriceMinor: 49999,
  },
  {
    id: "500-1000",
    name: "৳500 – ৳1,000",
    minPriceMinor: 50000,
    maxPriceMinor: 100000,
  },
  { id: "over-1000", name: "Over ৳1,000", minPriceMinor: 100001 },
]

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
]

export function readShopSearchParams(searchParams: URLSearchParams) {
  const search = searchParams.get("search")?.trim() ?? ""
  const rawCategoryId = searchParams.get("categoryId")?.trim() ?? ""
  const rawStoreId = searchParams.get("storeId")?.trim() ?? ""
  const rawPriceRange = searchParams.get("priceRange")?.trim() ?? ""
  const rawSort = searchParams.get("sort")?.trim() ?? ""

  return {
    search,
    categoryId: OBJECT_ID_REGEX.test(rawCategoryId) ? rawCategoryId : "",
    storeId: OBJECT_ID_REGEX.test(rawStoreId) ? rawStoreId : "",
    priceRange: PRICE_RANGES.some((range) => range.id === rawPriceRange)
      ? rawPriceRange
      : "",
    inStockOnly: searchParams.get("inStock") === "true",
    onSaleOnly: searchParams.get("offers") === "true",
    sort: SORT_OPTIONS.some((option) => option.value === rawSort)
      ? rawSort
      : "featured",
  }
}

export function buildShopUrl(
  pathname: string,
  currentParams: URLSearchParams,
  updates: Record<string, string | boolean | undefined>,
) {
  const params = new URLSearchParams(currentParams.toString())

  for (const [key, value] of Object.entries(updates)) {
    if (
      value === undefined ||
      value === "" ||
      value === false ||
      (key === "sort" && value === "featured")
    ) {
      params.delete(key)
    } else {
      params.set(key, String(value))
    }
  }

  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}
