import Link from "next/link"
import { ShoppingBag } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

export const metadata = { title: "Customer Overview" }

export default function CustomerOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Customer Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your order summary and recent activity will appear here once connected.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#E8F4E7] text-primary dark:bg-muted dark:text-accent">
          <ShoppingBag className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Order analytics pending
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Live order counts and recent order statuses will be connected in S18 and C25.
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
