import Link from "next/link"
import { Store } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

export const metadata = { title: "Store Manager Overview" }

export default function ManagerOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Store Manager Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Store inventory metrics, low-stock alerts, and sales charts will appear here once connected.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#E8F4E7] text-primary dark:bg-muted dark:text-accent">
          <Store className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Store analytics pending
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Live store-scoped product and order metrics will be wired in S18 and C26.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", className: "h-10 px-4" })}
          >
            Back to Store
          </Link>
        </div>
      </div>
    </div>
  )
}
