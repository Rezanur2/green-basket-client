export interface CartItem {
  productId: string
  name: string
  imageUrl: string
  unit: string
  storeId: string
  storeName: string
  priceMinor: number
  discountPriceMinor: number | null
  effectivePriceMinor: number
  qty: number
  stock: number
  lineTotalMinor: number
  lineDiscountMinor: number
  isAvailable: boolean
}

export interface CartWarning {
  productId: string
  code: "UNAVAILABLE" | "INSUFFICIENT_STOCK"
  message: string
  availableStock: number
}

export interface CartData {
  id: string | null
  items: CartItem[]
  totalQty: number
  subtotalMinor: number
  discountMinor: number
  totalMinor: number
  warnings: CartWarning[]
  updatedAt: string | null
}
