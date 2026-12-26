import { formatBdtMinor } from "./order-formatters"
import type { ScopedOrderDetail } from "@/types/order"

export function OrderTotals({ order }: { order: ScopedOrderDetail }) {
  return (
    <div className="space-y-2 text-sm tabular-nums [&_span:last-child]:shrink-0 [&_span:last-child]:whitespace-nowrap">
      <div className="flex justify-between gap-2 text-muted-foreground">
        <span>Subtotal</span>
        <span>{formatBdtMinor(order.subtotalMinor)}</span>
      </div>
      {order.discountMinor > 0 && (
        <div className="flex justify-between gap-2 text-secondary dark:text-primary">
          <span>Discount savings (included)</span>
          <span>{formatBdtMinor(order.discountMinor)}</span>
        </div>
      )}
      <div className="flex justify-between gap-2 text-muted-foreground">
        <span>Delivery fee</span>
        <span>{formatBdtMinor(order.deliveryFeeMinor)}</span>
      </div>
      <div className="flex justify-between gap-2 border-t pt-2 font-semibold">
        <span>Total</span>
        <span>{formatBdtMinor(order.totalMinor)}</span>
      </div>
    </div>
  )
}
