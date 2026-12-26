"use client"

import Link from "next/link"
import { Banknote, CheckCircle2, Store } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { CreateOrderResponseData } from "@/types/order"

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
})

interface CheckoutConfirmationProps {
  checkout: CreateOrderResponseData
}

export function CheckoutConfirmation({ checkout }: CheckoutConfirmationProps) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card className="gap-0 border-primary/30 pt-0">
        <CardHeader className="border-b bg-[#E8F4E7]/60 pt-5 dark:bg-muted/40">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-xl font-semibold">
                  Order placed successfully
                </CardTitle>
                <p className="mt-1 text-sm wrap-break-word text-muted-foreground">
                  Checkout reference:{" "}
                  <span className="font-mono font-medium break-all text-foreground">
                    {checkout.checkoutId}
                  </span>
                </p>
              </div>
            </div>

            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
              <Banknote className="size-3.5" aria-hidden="true" />
              Cash on Delivery · Unpaid
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          <p className="text-sm text-muted-foreground">
            {checkout.orders.length > 1 &&
              "Your order has been split by store. "}
            Pay in cash when your groceries arrive at your door.
          </p>

          <div className="space-y-4">
            {checkout.orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Store className="size-4 text-primary" aria-hidden="true" />
                    <span className="font-semibold text-foreground">
                      {order.storeName}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-medium break-all text-foreground">
                      {order.orderNumber}
                    </span>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 font-medium text-secondary-foreground">
                      {order.orderStatus}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-0.5 font-medium text-foreground">
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <ul className="mt-3 space-y-2 text-sm">
                  {order.items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-muted-foreground">
                        {item.name} × {item.qty}
                      </span>
                      <span className="font-medium text-foreground tabular-nums">
                        {currency.format(item.lineTotalMinor / 100)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
                  <span className="text-muted-foreground">
                    Delivery fee:{" "}
                    <span className="font-medium text-foreground tabular-nums">
                      {currency.format(order.deliveryFeeMinor / 100)}
                    </span>
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    Store total: {currency.format(order.totalMinor / 100)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-baseline justify-between rounded-xl border border-border bg-muted/40 px-4 py-3">
            <span className="text-sm font-semibold text-foreground">
              Total payable on delivery
            </span>
            <span className="text-2xl font-semibold text-foreground tabular-nums">
              {currency.format(checkout.totalMinor / 100)}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/shop"
              className={buttonVariants({
                size: "lg",
                className: "w-full sm:w-auto h-10 px-6",
              })}
            >
              Continue Shopping
            </Link>
            <Link
              href="/dashboard/customer"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "w-full sm:w-auto h-10 px-6",
              })}
            >
              Go to Dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
