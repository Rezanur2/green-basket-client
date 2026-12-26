import { PaymentResultView } from "@/features/checkout/payment-result-view"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Payment Failed",
}

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{ checkoutId?: string; orderId?: string }>
}) {
  const params = await searchParams
  return (
    <PaymentResultView
      variant="fail"
      checkoutId={params.checkoutId}
      orderId={params.orderId}
    />
  )
}
