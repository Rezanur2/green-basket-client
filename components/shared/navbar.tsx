"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { CartButton } from "@/features/cart/cart-button"
import { Logo } from "@/components/shared/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import Userinfo, { getDashboardHref } from "./Userinfo"

interface NavbarProps {
  cartCount?: number
}

export function Navbar({ cartCount }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const currentPath = usePathname()

  function isActiveLink(href: string) {
    return currentPath === href || currentPath.startsWith(`${href}/`)
  }
  const { data: session, isPending } = authClient.useSession()
  const sessionUser = session?.user

  const isCustomer = sessionUser?.role === "CUSTOMER"
  const showCart =
    !isPending && (!sessionUser || isCustomer)

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
    ...(isCustomer ? [{ href: "/dashboard/customer/assistant", label: "AI Assistant" }] : []),
  ]

  const dashboardHref = getDashboardHref(sessionUser?.role)

  return (
    <header className="sticky top-0 z-40 border-b border-secondary/10 bg-linear-to-r from-[#E0F3E6] via-[#FAFCF5] to-[#EFF7DA] dark:border-border dark:from-background dark:via-background dark:to-background">
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-1.5 px-2.5 min-[375px]:gap-2 min-[375px]:px-5 sm:h-17 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-12">
        <Link
          href="/"
          className="flex shrink-0 items-center justify-self-start rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Primary navigation"
          className={`hidden items-center gap-8 whitespace-nowrap ${isCustomer ? "lg:flex" : "md:flex"}`}
        >
          {navLinks.map((item) => {
            const isActive = isActiveLink(item.href)
            return (
              <Link
                key={item.href}
                aria-current={isActive ? "page" : undefined}
                href={item.href}
                className={
                  isActive
                    ? "-mx-3 rounded-full px-3 py-2 text-sm font-semibold text-secondary dark:text-accent underline decoration-2 underline-offset-8 transition-colors hover:bg-[#CBE8D2] dark:hover:bg-muted active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    : "-mx-3 rounded-full px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                }
              >
                {item.label}
              </Link>
            )
          })}
          {sessionUser && (
            <Link
              href={dashboardHref}
              className="-mx-3 rounded-full px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center justify-self-end gap-1 min-[375px]:gap-2 sm:gap-3">
          {showCart && (
            <CartButton href={isCustomer ? undefined : "/cart"} cartCount={cartCount} />
          )}

          <ThemeToggle />

          <Userinfo variant="desktop" />

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              aria-label="Open navigation menu"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-secondary/15 text-secondary transition-colors hover:border-secondary/30 hover:bg-[#CBE8D2] hover:text-secondary active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[375px]:h-10 min-[375px]:w-10 dark:border-border dark:text-accent dark:hover:border-accent/40 dark:hover:bg-muted dark:hover:text-accent ${isCustomer ? "lg:hidden" : "md:hidden"}`}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </SheetTrigger>

            <SheetContent>
              <SheetHeader>
                <SheetTitle>
                  <span className="text-primary">Green</span>Basket
                </SheetTitle>
              </SheetHeader>

              <nav
                aria-label="Mobile navigation"
                className="mt-5 flex flex-1 flex-col gap-1.5"
              >
                {navLinks.map((item) => {
                  const isActive = isActiveLink(item.href)
                  return (
                    <Link
                      key={item.href}
                      aria-current={isActive ? "page" : undefined}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={
                        isActive
                          ? "rounded-lg bg-[#E8F4E7] px-3.5 py-2.5 text-sm font-semibold text-secondary transition-colors hover:bg-[#CBE8D2] dark:bg-muted dark:text-accent dark:hover:bg-secondary active:brightness-90 focus-visible:outline-2 focus-visible:outline-ring"
                          : "rounded-lg px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      }
                    >
                      {item.label}
                    </Link>
                  )
                })}
                {sessionUser && (
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Dashboard
                  </Link>
                )}
              </nav>

              <Userinfo
                variant="mobile"
                onAction={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
