"use client"

import { useContext, useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  PackageCheck,
  Banknote,
  Clock3,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  PackageX,
  TriangleAlert,
  Truck,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import {
  fetchManagerAnalytics,
  type ManagerAnalytics,
} from "./manager-analytics"
import { AssignedStoreContext } from "@/features/dashboard/dashboard-shell"
import { PendingCountContext } from "@/features/dashboard/pending-count"
import { InventoryHealth, SalesSummary } from "./overview-charts"

const metrics = [
  { key: "total", label: "Total products", icon: Package },
  { key: "available", label: "Available products", icon: PackageCheck },
  { key: "lowStock", label: "Low stock", icon: TriangleAlert },
  { key: "outOfStock", label: "Out of stock", icon: PackageX },
  { key: "orders", label: "Total orders", icon: ShoppingBag },
  { key: "pending", label: "Pending orders", icon: Clock3 },
  { key: "completed", label: "Completed orders", icon: Truck },
  { key: "sales", label: "Total sales", icon: Banknote },
] as const

export function ManagerOverview() {
  const store = useContext(AssignedStoreContext)
  if (!store?.isActive) return null

  return <StoreOverview key={store.id} storeName={store.name} />
}

function StoreOverview({ storeName }: { storeName: string }) {
  const { beginReport } = useContext(PendingCountContext)
  const [analytics, setAnalytics] = useState<ManagerAnalytics | null>(null)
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
    const report = beginReport()
    fetchManagerAnalytics(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        // The overview's pending metric also includes orders already in progress.
        const pending = Array.isArray(data.orderStatusSeries)
          ? data.orderStatusSeries.find((item) => item.status === "PENDING")
          : null
        report(pending?.count ?? null)
        setAnalytics(data)
        setStatus("ready")
      })
      .catch(() => {
        if (controller.signal.aborted) return
        report(null)
        setStatus("failed")
      })
    return () => controller.abort()
  }, [attempt, beginReport])

  return (
    <div className="@container space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Store Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Inventory, orders and sales for {storeName}.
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
            href="/dashboard/manager/add-product"
            className={buttonVariants({ className: "h-10 gap-2 px-4" })}
          >
            <Plus aria-hidden="true" />
            Add Product
          </Link>
        </div>
      </div>

      {status === "failed" && (
        <Card role="alert" className="items-center gap-3 p-8 text-center">
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <p>
            {analytics
              ? "Refresh failed. Showing the last available figures."
              : "Unable to load store analytics. Please try again."}
          </p>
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
              const isSales = key === "sales"
              return (
                <div
                  key={key}
                  className={`flex min-w-0 flex-col justify-between gap-2 p-3 @lg:p-5 ${isSales ? "bg-sidebar-accent" : "bg-card"}`}
                >
                  <dt className="flex items-center justify-between gap-2 text-xs font-medium text-foreground/75 @lg:text-[13px]">
                    {label}
                    <Icon
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd
                    className={`font-semibold tracking-tight wrap-anywhere tabular-nums ${isSales ? "text-base text-secondary @lg:text-xl dark:text-primary" : "text-2xl @lg:text-3xl"}`}
                  >
                    {!analytics ? (
                      <Skeleton className="h-8 w-2/3" />
                    ) : isSales ? (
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
                <SalesSummary
                  series={analytics.salesSeries}
                  revenue={analytics.revenue}
                />
                <InventoryHealth series={analytics.inventorySeries} />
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
