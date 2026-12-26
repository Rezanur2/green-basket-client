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

export const SHOP_PAGE_LIMIT = 12

export function bdtInputToMinor(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0) return undefined
  const minor = Math.round(parsed * 100)
  return Number.isSafeInteger(minor) ? minor : undefined
}

function parseMinorParam(raw: string | null): number | undefined {
  const trimmed = raw?.trim() ?? ""
  if (!/^\d+$/.test(trimmed)) return undefined
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined
}

export function readShopSearchParams(searchParams: URLSearchParams) {
  const search = searchParams.get("search")?.trim() ?? ""
  const rawCategoryId = searchParams.get("categoryId")?.trim() ?? ""
  const rawStoreId = searchParams.get("storeId")?.trim() ?? ""
  const rawPriceRange = searchParams.get("priceRange")?.trim() ?? ""
  const rawSort = searchParams.get("sort")?.trim() ?? ""
  const rawPage = searchParams.get("page")?.trim() ?? ""
  const parsedPage = /^\d+$/.test(rawPage) ? Number(rawPage) : 1
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1

  const priceRange = PRICE_RANGES.some((range) => range.id === rawPriceRange)
    ? rawPriceRange
    : ""
  const minPriceMinor = priceRange
    ? undefined
    : parseMinorParam(searchParams.get("minPriceMinor"))
  const maxPriceMinor = priceRange
    ? undefined
    : parseMinorParam(searchParams.get("maxPriceMinor"))

  return {
    search,
    categoryId: OBJECT_ID_REGEX.test(rawCategoryId) ? rawCategoryId : "",
    storeId: OBJECT_ID_REGEX.test(rawStoreId) ? rawStoreId : "",
    priceRange,
    minPriceMinor,
    maxPriceMinor,
    inStockOnly: searchParams.get("inStock") === "true",
    onSaleOnly: searchParams.get("offers") === "true",
    sort: SORT_OPTIONS.some((option) => option.value === rawSort)
      ? rawSort
      : "featured",
    page,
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
      (key === "sort" && value === "featured") ||
      (key === "page" && value === "1")
    ) {
      params.delete(key)
    } else {
      params.set(key, String(value))
    }
  }

  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}
