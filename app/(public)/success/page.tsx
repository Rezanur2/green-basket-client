import { PaymentResultView } from "@/features/checkout/payment-result-view"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Payment Status",
}

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ checkoutId?: string; orderId?: string }>
}) {
  const params = await searchParams
  return (
    <PaymentResultView
      variant="success"
      checkoutId={params.checkoutId}
      orderId={params.orderId}
    />
  )
}
