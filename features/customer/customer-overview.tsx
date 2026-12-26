"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  AlertCircle,
  CircleCheck,
  CircleX,
  Clock3,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ORDER_STATUS_LABELS } from "@/features/orders/order-formatters"
import {
  fetchCustomerAnalytics,
  type CustomerAnalytics,
} from "./customer-analytics"
import { RecentOrders } from "./recent-orders"

const metrics = [
  {
    key: "totalOrders",
    label: "Total orders",
    icon: ReceiptText,
    color: "bg-sidebar-accent text-secondary dark:text-primary",
  },
  {
    key: "pendingOrders",
    label: "Pending orders",
    icon: Clock3,
    color:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  },
  {
    key: "completedOrders",
    label: "Completed orders",
    icon: CircleCheck,
    color: "bg-primary/10 text-primary",
  },
  {
    key: "cancelledOrders",
    label: "Cancelled orders",
    icon: CircleX,
    color: "bg-destructive/10 text-destructive",
  },
] as const

const statusColors = {
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-chart-2",
  PROCESSING: "bg-blue-500",
  READY_FOR_DELIVERY: "bg-chart-4",
  OUT_FOR_DELIVERY: "bg-violet-500",
  DELIVERED: "bg-chart-1",
  CANCELLED: "bg-destructive",
}

function OrderActivity({
  series,
}: {
  series: CustomerAnalytics["statusSeries"]
}) {
  const total = series.reduce((sum, item) => sum + item.count, 0)
  return (
    <Card className="gap-3 p-4 sm:p-5">
      <h2 className="text-lg font-semibold tracking-tight">Order activity</h2>
      {total === 0 ? (
        <p className="text-muted-foreground">
          Your order activity will appear here after your first order.
        </p>
      ) : (
        <>
          <p className="-mt-2 text-xs text-muted-foreground">
            The pending total includes all orders from Pending through Out for
            Delivery.
          </p>
          <div
            aria-hidden="true"
            className="flex h-4 overflow-hidden rounded-full"
          >
            {series.map(({ status, count }) => (
              <div
                key={status}
                className={statusColors[status]}
                style={{ width: `${(100 * count) / total}%` }}
              />
            ))}
          </div>
          <dl className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
            {series.map(({ status, count }) => (
              <div key={status} className="flex items-center gap-1.5">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className={`size-2.5 rounded-full ${statusColors[status]}`}
                  />
                  {ORDER_STATUS_LABELS[status]}
                </dt>
                <dd className="font-semibold tabular-nums">
                  {count.toLocaleString("en-BD")}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  )
}

export function CustomerOverview() {
  const { data: session } = authClient.useSession()
  if (!session?.user) return null
  return <Overview key={session.user.id} name={session.user.name} />
}

function Overview({ name }: { name: string }) {
  const firstName = name?.trim().split(/\s+/)[0]
  const [analytics, setAnalytics] = useState<CustomerAnalytics | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading"
  )
  const [attempt, setAttempt] = useState(0)
  const loading = status === "loading"

  function refreshAnalytics() {
    if (loading) return
    setStatus("loading")
    setAttempt((current) => current + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchCustomerAnalytics(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setAnalytics(data)
        setStatus("ready")
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("failed")
      })
    return () => controller.abort()
  }, [attempt])

  return (
    <div className="@container space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back!"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your deliveries and review recent orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="h-10 gap-2"
            disabled={loading}
            aria-busy={loading}
            aria-label="Refresh analytics"
            onClick={refreshAnalytics}
          >
            <RefreshCw
              className={loading ? "motion-safe:animate-spin" : undefined}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Link
            href="/shop"
            className={buttonVariants({ className: "h-10 gap-2 px-4" })}
          >
            <ShoppingBag aria-hidden="true" />
            Shop Fresh Groceries
          </Link>
        </div>
      </div>
      {status === "failed" && (
        <Card role="alert" className="items-center gap-3 p-6 text-center">
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p>
            {analytics
              ? "Refresh failed. Showing your last available orders."
              : "Unable to load your orders. Please try again."}
          </p>
          <Button variant="outline" onClick={refreshAnalytics}>
            <RefreshCw aria-hidden="true" />
            Retry
          </Button>
        </Card>
      )}
      {(analytics || loading) && (
        <div aria-busy={loading} className="space-y-5 sm:space-y-6">
          <dl className="grid grid-cols-2 gap-3 @lg:gap-4 @[54rem]:grid-cols-4">
            {metrics.map(({ key, label, icon: Icon, color }) => (
              <div
                key={key}
                className="relative flex flex-col justify-between gap-2 rounded-xl border bg-card p-3 @lg:p-5"
              >
                <dt className="flex items-center justify-between gap-1 text-xs font-medium text-foreground/75 @lg:text-[13px]">
                  {label}
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-lg @lg:absolute @lg:top-1/2 @lg:right-4 @lg:size-10 @lg:-translate-y-1/2 ${color}`}
                  >
                    <Icon className="size-4 @lg:size-5" aria-hidden="true" />
                  </span>
                </dt>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums @lg:text-3xl">
                  {analytics ? (
                    analytics.overview[key].toLocaleString("en-BD")
                  ) : (
                    <Skeleton className="h-8 w-16" />
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {analytics ? (
            <>
              <OrderActivity series={analytics.statusSeries} />
              <RecentOrders orders={analytics.recentOrders} />
            </>
          ) : (
            <>
              <Skeleton className="h-36 rounded-xl" />
              <Skeleton className="h-72 rounded-xl" />
            </>
          )}
        </div>
      )}
    </div>
  )
}
