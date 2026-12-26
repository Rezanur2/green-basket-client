import { ShoppingCart } from "@/features/cart/shopping-cart"

export const dynamic = "force-dynamic"
export const metadata = { title: "My Cart" }

export default function DashboardCartPage() {
  return <ShoppingCart basePath="/dashboard/customer" />
}
