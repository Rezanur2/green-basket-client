import { CheckoutView } from "@/features/checkout/checkout-view"

export const dynamic = "force-dynamic"
export const metadata = { title: "Checkout" }

export default function DashboardCheckoutPage() {
  return <CheckoutView basePath="/dashboard/customer" />
}
