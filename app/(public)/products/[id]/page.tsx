import { ProductDetails } from "@/features/products/product-details"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Product Details",
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProductDetails productId={id} />
}
