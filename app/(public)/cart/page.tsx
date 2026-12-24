import { ShoppingCart } from "@/features/cart/shopping-cart"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Shopping Cart",
}

export default function CartPage() {
  return <ShoppingCart />
}
