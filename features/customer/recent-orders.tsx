import Link from "next/link"
import { ArrowRight, Eye, PackageOpen } from "lucide-react"

import { OrderNumber } from "@/features/orders/order-number"
import {
  formatBdtMinor,
  formatOrderDate,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/features/orders/order-formatters"
import type { CustomerAnalytics } from "./customer-analytics"

const ordersPath = "/dashboard/customer/orders"
const linkStyle =
  "inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:underline dark:text-primary"

export function RecentOrders({
  orders,
}: {
  orders: CustomerAnalytics["recentOrders"]
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Recent orders</h2>
        <Link href={ordersPath} className={linkStyle}>
          View All Orders <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {orders.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm">
          <PackageOpen
            className="mx-auto mb-2 size-7 text-muted-foreground"
            aria-hidden="true"
          />
          No recent orders yet.
        </div>
      ) : (
        <div className="@[54rem]:overflow-x-auto @[54rem]:rounded-xl @[54rem]:border">
          <table
            aria-label="Recent orders"
            className="block w-full text-left text-[13px] @[54rem]:table @[54rem]:bg-card"
          >
            <thead className="hidden border-b bg-muted/30 text-xs text-muted-foreground @[54rem]:table-header-group [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-medium">
              <tr>
                <th className="pl-4!">Order ID</th>
                <th>Store</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order status</th>
                <th className="pr-4! text-right">Action</th>
              </tr>
            </thead>
            <tbody className="grid gap-3 @[42rem]:grid-cols-2 @[54rem]:table-row-group @[54rem]:divide-y">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border bg-card p-4 @[54rem]:table-row @[54rem]:rounded-none @[54rem]:border-x-0 @[54rem]:border-t-0 @[54rem]:last:border-b-0 @[54rem]:hover:bg-muted/20 @[54rem]:[&_td]:px-2 @[54rem]:[&_td]:py-2.5"
                >
                  <td className="@[54rem]:pl-4!">
                    <OrderNumber orderNumber={order.orderNumber} />
                  </td>
                  <td className="order-2 w-full font-semibold wrap-anywhere @[54rem]:w-auto @[54rem]:max-w-48 @[54rem]:font-medium">
                    {order.storeName}
                  </td>
                  <td className="order-3 w-full whitespace-nowrap text-muted-foreground @[54rem]:w-auto">
                    {formatOrderDate(order.createdAt)}
                  </td>
                  <td className="order-1 ml-auto font-semibold whitespace-nowrap tabular-nums">
                    {formatBdtMinor(order.totalMinor)}
                  </td>
                  <td className="order-4">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getPaymentStatusBadgeClass(order.paymentStatus)}`}
                    >
                      {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>
                  </td>
                  <td className="order-5">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getOrderStatusBadgeClass(order.orderStatus)}`}
                    >
                      {ORDER_STATUS_LABELS[order.orderStatus]}
                    </span>
                  </td>
                  <td className="order-6 w-full border-t pt-2 text-right @[54rem]:w-auto @[54rem]:border-0 @[54rem]:pr-4!">
                    <Link
                      href={`${ordersPath}/${order.id}`}
                      aria-label={`View order #${order.orderNumber}`}
                      className={`${linkStyle} min-h-8`}
                    >
                      <Eye className="size-4" aria-hidden="true" /> Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
