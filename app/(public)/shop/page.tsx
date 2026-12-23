import { Suspense } from "react"
import { ProductCardSkeleton } from "@/components/shared/product-card"
import { ShopCatalog } from "@/features/shop/shop-catalog"

export const metadata = {
  title: "Shop",
}

function ShopCatalogFallback() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopCatalogFallback />}>
      <ShopCatalog />
    </Suspense>
  )
}
