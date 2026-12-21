import Link from "next/link"
import { ArrowRight, BarChart3 } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

export const metadata = { title: "Admin Overview" }

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform metrics and charts will appear here once analytics APIs are connected.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#E8F4E7] text-primary dark:bg-muted dark:text-accent">
          <BarChart3 className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Live analytics pending
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Real MongoDB aggregation statistics (customers, managers, stores, products, orders, and revenue) will be wired in S18 and C27.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/admin/users"
            className={buttonVariants({ className: "h-10 gap-2 px-4" })}
          >
            <span>Open Manage Users</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className: "h-10 px-4",
            })}
          >
            Back to Store
          </Link>
        </div>
      </div>
    </div>
  )
}
