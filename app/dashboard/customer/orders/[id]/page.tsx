import { OrderDetailView } from "@/features/orders/order-detail-view"

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <OrderDetailView
      key={id}
      orderId={id}
      backHref="/dashboard/customer/orders"
      mode="customer"
    />
  )
}
