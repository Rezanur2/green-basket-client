import { PaymentResultView } from "@/features/checkout/payment-result-view"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Payment Cancelled",
}

export default async function PaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ checkoutId?: string; orderId?: string }>
}) {
  const params = await searchParams
  return (
    <PaymentResultView
      variant="cancel"
      checkoutId={params.checkoutId}
      orderId={params.orderId}
    />
  )
}
