import Link from "next/link"
import { ArrowLeft, Search, Sprout } from "lucide-react"
import { Footer } from "@/components/shared/footer"
import { Navbar } from "@/components/shared/navbar"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Sprout className="size-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-sm font-semibold text-primary">404</p>
          <h1 className="mt-1 font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Page not found
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground">
            The page you requested does not exist or may have been moved.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className={buttonVariants({ className: "h-10 gap-2 px-5" })}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
            <Link
              href="/shop"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 gap-2 px-5",
              })}
            >
              <Search className="size-4" aria-hidden="true" />
              Browse Shop
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
