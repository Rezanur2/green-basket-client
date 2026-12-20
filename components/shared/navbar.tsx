"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu, ShoppingCart } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Logo } from "@/components/shared/logo"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export interface NavbarUser {
  name: string
  role: "CUSTOMER" | "MANAGER" | "ADMIN"
}

interface NavbarProps {
  user?: NavbarUser | null
  cartCount?: number
  activePath?: string
}

export function Navbar({
  user = null,
  cartCount = 0,
  activePath = "/",
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
  ]

  const dashboardHref = user
    ? `/dashboard/${user.role.toLowerCase()}`
    : "/dashboard"

  return (
    <header className="sticky top-0 z-40 border-b border-secondary/10 bg-linear-to-r from-[#E0F3E6] via-[#FAFCF5] to-[#EFF7DA] dark:border-border dark:from-background dark:via-background dark:to-background">
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-2 px-4 min-[375px]:px-5 sm:h-17 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-12">
        <Link
          href="/"
          className="flex shrink-0 items-center justify-self-start rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => {
            const isActive = activePath === item.href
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
          {user && (
            <Link
              href={dashboardHref}
              className="border-b-2 border-transparent py-2 text-sm font-semibold text-foreground transition-colors hover:text-secondary dark:hover:text-accent active:brightness-90 focus-visible:outline-2 focus-visible:outline-ring"
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center justify-self-end gap-2 sm:gap-3">
          <Link
            href="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="inline-flex h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold text-foreground transition-colors hover:bg-[#CBE8D2] hover:text-secondary dark:hover:text-accent dark:hover:bg-muted active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ShoppingCart className="h-4 w-4 text-secondary dark:text-accent" aria-hidden="true" />
            <span className="hidden md:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums">
              {cartCount}
            </span>
          </Link>

          {user ? (
            <Link
              href={dashboardHref}
              className={buttonVariants({
                variant: "outline",
                className: "max-md:hidden h-10 dark:hover:text-accent focus-visible:ring-ring!",
              })}
            >
              {user.name}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({
                  variant: "outline",
                  className:
                    "max-md:hidden h-10 rounded-full border-transparent bg-transparent px-4 text-secondary shadow-none hover:bg-[#CBE8D2]! hover:text-secondary dark:hover:text-accent dark:hover:bg-muted! active:brightness-90 dark:text-accent focus-visible:ring-ring!",
                })}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={buttonVariants({
                  className: "max-md:hidden h-10 rounded-full px-5 bg-secondary text-secondary-foreground hover:bg-primary! dark:bg-accent dark:text-accent-foreground dark:hover:bg-[#DAFF91]! active:brightness-90 focus-visible:ring-ring!",
                })}
              >
                Register
              </Link>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#C5C7C3] dark:border-input bg-card text-foreground transition-colors hover:bg-muted active:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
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
                  const isActive = activePath === item.href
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
                {user && (
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:bg-border focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Dashboard
                  </Link>
                )}
              </nav>

              {!user && (
                <div className="mt-auto grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={buttonVariants({
                      variant: "outline",
                      className:
                        "h-10 border-[#C5C7C3] bg-card text-secondary hover:bg-[#CBE8D2]! hover:text-secondary dark:hover:text-accent dark:hover:bg-muted! active:brightness-90 dark:text-accent focus-visible:ring-ring!",
                    })}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className={buttonVariants({
                      className: "h-10 hover:bg-secondary! dark:hover:bg-[#DAFF91]! active:brightness-90 focus-visible:ring-ring!",
                    })}
                  >
                    Register
                  </Link>
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
