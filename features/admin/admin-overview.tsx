"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  BadgeCheck,
  Banknote,
  Clock3,
  Package,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Store,
  UserRoundCheck,
  Users,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import { fetchAdminAnalytics, type AdminAnalytics } from "./admin-analytics"
import { OrderDistribution, RevenueTrend } from "./overview-charts"

const metrics = [
  { key: "totalCustomers", label: "Total customers", icon: Users },
  { key: "totalManagers", label: "Total store managers", icon: BadgeCheck },
  { key: "totalStores", label: "Total stores", icon: Store },
  { key: "totalProducts", label: "Total products", icon: Package },
  { key: "totalOrders", label: "Total orders", icon: ShoppingBag },
  { key: "pendingOrders", label: "Pending orders", icon: Clock3 },
  { key: "deliveredOrders", label: "Delivered orders", icon: PackageCheck },
  { key: "totalRevenueMinor", label: "Total revenue", icon: Banknote },
] as const

export function AdminOverview() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
  const [attempt, setAttempt] = useState(0)
  const loading = status === "loading"

  function refreshAnalytics() {
    if (loading) return
    setStatus("loading")
    setAttempt((current) => current + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchAdminAnalytics(controller.signal)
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
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Platform Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Customers, orders and payments across all stores.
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
            <RefreshCw className={loading ? "motion-safe:animate-spin" : undefined} aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Link
            href="/dashboard/admin/managers"
            className={buttonVariants({ className: "h-10 gap-2 px-4" })}
          >
            <UserRoundCheck aria-hidden="true" />
            Review Store Managers
          </Link>
        </div>
      </div>

      {status === "failed" && (
        <Card role="alert" className="items-center gap-3 p-8 text-center">
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p>{analytics
            ? "Refresh failed. Showing the last available figures."
            : "Unable to load platform analytics. Please try again."}</p>
          <Button variant="outline" onClick={refreshAnalytics}>
            <RefreshCw aria-hidden="true" />
            Retry
          </Button>
        </Card>
      )}
      {(analytics || loading) && (
        <div className="space-y-5 sm:space-y-6" aria-busy={loading}>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border @[54rem]:grid-cols-4">
            {metrics.map(({ key, label, icon: Icon }) => {
              const isRevenue = key === "totalRevenueMinor"
              return (
                <div
                  key={key}
                  className={`flex min-w-0 flex-col justify-between gap-2 p-3 @lg:p-5 ${isRevenue ? "bg-sidebar-accent" : "bg-card"}`}
                >
                  <dt className="flex items-center justify-between gap-2 text-xs font-medium text-foreground/75 @lg:text-[13px]">
                    {label}
                    <Icon
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd
                    className={`font-semibold tracking-tight wrap-anywhere tabular-nums ${isRevenue ? "text-base text-secondary @lg:text-xl dark:text-primary" : "text-2xl @lg:text-3xl"}`}
                  >
                    {!analytics ? (
                      <Skeleton className="h-8 w-2/3" />
                    ) : isRevenue ? (
                      formatBdtMinor(analytics.overview[key])
                    ) : (
                      analytics.overview[key].toLocaleString("en-BD")
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
          <div className="grid gap-5 @[54rem]:grid-cols-[minmax(0,1.65fr)_minmax(21rem,1fr)]">
            {analytics ? (
              <>
                <RevenueTrend
                  series={analytics.revenueSeries}
                  revenue={analytics.revenue}
                />
                <OrderDistribution series={analytics.orderStatusSeries} />
              </>
            ) : (
              <>
                <Skeleton className="h-96 rounded-xl" />
                <Skeleton className="h-96 rounded-xl" />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
