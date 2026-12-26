"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AlertTriangle, Home, LayoutDashboard, RefreshCw } from "lucide-react"
import { Logo } from "@/components/shared/logo"
import { Button, buttonVariants } from "@/components/ui/button"

function getDashboardRecoveryHref(pathname: string | null) {
  if (!pathname) return null
  if (pathname.startsWith("/dashboard/admin")) return "/dashboard/admin"
  if (pathname.startsWith("/dashboard/manager")) return "/dashboard/manager"
  if (pathname.startsWith("/dashboard/customer")) return "/dashboard/customer"
  return null
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const pathname = usePathname()
  const dashboardHref = getDashboardRecoveryHref(pathname)

  useEffect(() => {
    console.error("Application error:", error.digest ?? error.message)
  }, [error])

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <Link href="/" className="inline-flex items-center">
            <Logo />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div
          role="alert"
          className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm sm:p-10"
        >
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Something went wrong
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground">
            An unexpected error interrupted this page. Try reloading, or return
            to a safe page.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={reset} className="h-10 gap-2 px-5">
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            {dashboardHref && (
              <Link
                href={dashboardHref}
                className={buttonVariants({
                  variant: "outline",
                  className: "h-10 gap-2 px-5",
                })}
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Back to Dashboard
              </Link>
            )}
            <Link
              href="/"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 gap-2 px-5",
              })}
            >
              <Home className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
