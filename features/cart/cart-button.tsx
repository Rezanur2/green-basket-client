"use client"

import Link from "next/link"
import { ShoppingCart } from "lucide-react"
import { useCart } from "./cart-context"

export function CartButton({ href, cartCount }: { href?: string; cartCount?: number }) {
  const { totalQty, setDrawerOpen } = useCart()
  const count = cartCount ?? totalQty
  const label = `Shopping cart, ${count} items`
  const className = "inline-flex h-10 items-center gap-1 rounded-full px-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[375px]:gap-2 min-[375px]:px-2"
  const content = (
    <>
      <ShoppingCart className="size-4 text-secondary dark:text-accent" aria-hidden="true" />
      <span className="hidden md:inline">Cart</span>
      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
        {count}
      </span>
    </>
  )

  return href ? (
    <Link href={href} aria-label={label} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={() => setDrawerOpen(true)} aria-label={label} className={className}>
      {content}
    </button>
  )
}
