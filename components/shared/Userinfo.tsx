"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, LayoutDashboard, LogOut, ShoppingBag } from "lucide-react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"

interface UserinfoProps {
  variant?: "desktop" | "mobile"
  customerDashboard?: boolean
  dashboard?: boolean
  onAction?: () => void
}

export function getDashboardHref(role?: string | null) {
  const normalized = role?.toLowerCase()
  if (normalized === "admin" || normalized === "manager") {
    return `/dashboard/${normalized}`
  }
  return "/dashboard/customer"
}

export async function signOutUser(router: {
  push: (href: string) => void
  refresh: () => void
}) {
  try {
    const { error } = await authClient.signOut()
    if (error) {
      toast.error("Sign out failed", {
        description: error.message || "Please try again.",
      })
      return
    }
    toast.info("Signed out", {
      description: "You have been logged out of GreenBasket.",
    })
    router.push("/")
    router.refresh()
  } catch {
    toast.error("Sign out failed", {
      description: "Unable to sign out right now.",
    })
  }
}

export default function Userinfo({
  variant = "desktop",
  customerDashboard = false,
  dashboard = false,
  onAction,
}: UserinfoProps) {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const handledOAuthRef = useRef(false)

  useEffect(() => {
    if (variant !== "desktop" || isPending || handledOAuthRef.current) return

    const params = new URLSearchParams(window.location.search)
    if (params.get("auth") !== "google") return

    const shouldRoleRedirect = params.get("roleRedirect") === "1"
    handledOAuthRef.current = true

    if (session?.user) {
      toast.success("Welcome back!", {
        description: "You have successfully signed in with Google.",
      })

      if (shouldRoleRedirect) {
        router.replace(getDashboardHref(session.user.role), { scroll: false })
        return
      }
    } else {
      toast.error("Google sign-in failed", {
        description: "Google sign-in was cancelled or could not be completed.",
      })
    }

    params.delete("auth")
    params.delete("roleRedirect")
    const nextQuery = params.toString()
    const basePath = nextQuery
      ? `${window.location.pathname}?${nextQuery}`
      : window.location.pathname
    router.replace(`${basePath}${window.location.hash}`, { scroll: false })
  }, [variant, isPending, session?.user, router])

  useEffect(() => {
    if (!menuOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [menuOpen])

  const user = session?.user
    
    const image = user?.image || "/default-avatar.png"

  async function handleLogout() {
    setMenuOpen(false)
    onAction?.()
    await signOutUser(router)
  }

  if (isPending) {
    if (variant === "mobile") {
      return <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
    }
    return (
      <div className="max-md:hidden flex w-44 justify-end">
        <div
          aria-hidden="true"
          className="h-10 w-36 animate-pulse rounded-full bg-muted"
        />
      </div>
    )
  }

  if (!user) {
    if (variant === "mobile") {
      return (
        <div className="mt-auto grid grid-cols-2 gap-2.5 border-t border-border pt-4">
          <Link
            href="/login"
            onClick={onAction}
            className={buttonVariants({
              variant: "outline",
              className:
                "h-10 border-[#C5C7C3] bg-card text-secondary hover:bg-[#CBE8D2]! hover:text-secondary focus-visible:ring-ring! active:brightness-90 dark:text-accent dark:hover:bg-muted! dark:hover:text-accent",
            })}
          >
            Login
          </Link>
          <Link
            href="/register"
            onClick={onAction}
            className={buttonVariants({
              className:
                "h-10 hover:bg-secondary! focus-visible:ring-ring! active:brightness-90 dark:hover:bg-[#DAFF91]!",
            })}
          >
            Register
          </Link>
        </div>
      )
    }

    return (
      <div className="max-md:hidden flex w-44 items-center justify-end gap-2">
        <Link
          href="/login"
          className={buttonVariants({
            variant: "outline",
            className:
              "h-10 rounded-full border-transparent bg-transparent px-4 text-secondary shadow-none hover:bg-[#CBE8D2]! hover:text-secondary focus-visible:ring-ring! active:brightness-90 dark:text-accent dark:hover:bg-muted! dark:hover:text-accent",
          })}
        >
          Login
        </Link>
        <Link
          href="/register"
          className={buttonVariants({
            className:
              "h-10 rounded-full bg-secondary px-5 text-secondary-foreground hover:bg-primary focus-visible:ring-ring! active:brightness-90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-[#DAFF91]! dark:hover:text-[#202820]!",
          })}
        >
          Register
        </Link>
      </div>
    )
  }

  const dashboardHref = getDashboardHref(user.role)
  const displayName = user.name?.trim() || user.email || "Account"
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

  if (variant === "mobile") {
    return (
      <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
        <div className="flex items-center gap-2.5 rounded-lg bg-card px-3 py-2">
          <Avatar className="size-8 shrink-0">
            <AvatarImage src={image ?? undefined} alt={displayName} />
            <AvatarFallback>{initials || "U"}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>
            {user.email && (
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleLogout}
          className="h-10 w-full justify-start gap-2 border-[#C5C7C3] bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </Button>
      </div>
    )
  }

  return (
    <div
      ref={menuRef}
      className={
        customerDashboard
          ? "relative"
          : dashboard
            ? "relative max-md:hidden flex justify-end"
            : "relative max-md:hidden flex w-44 justify-end"
      }
    >
      <Button
        type="button"
        variant="outline"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`Account menu for ${displayName}`}
        onClick={() => setMenuOpen((prev) => !prev)}
        className="h-10 gap-2 rounded-full border-[#C5C7C3] bg-card pr-3 pl-1.5 text-foreground hover:bg-[#CBE8D2]! hover:text-secondary max-md:w-10 max-md:px-0 dark:border-input dark:hover:bg-muted! dark:hover:text-accent"
      >
        <Avatar className="size-7 shrink-0">
          <AvatarImage src={user.image ?? undefined} alt={displayName} />
          <AvatarFallback>{initials || "U"}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-28 truncate text-sm font-semibold md:inline">
          {displayName}
        </span>
        <ChevronDown className="hidden h-4 w-4 opacity-70 md:block" aria-hidden="true" />
      </Button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-lg"
        >
          <div className="flex items-center gap-2.5 border-b border-border px-2.5 py-2">
            <Avatar className="size-9 shrink-0">
              <AvatarImage src={user.image ?? undefined} alt={displayName} />
              <AvatarFallback>{initials || "U"}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {displayName}
              </p>
              {user.email && (
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              )}
            </div>
          </div>

          <Link
            role="menuitem"
            href={dashboardHref}
            onClick={() => setMenuOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden="true" />
            Dashboard
          </Link>

          {customerDashboard && (
            <Link
              role="menuitem"
              href="/shop"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ShoppingBag className="size-4 text-primary" aria-hidden="true" />
              Browse Shop
            </Link>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      )}
    </div>
  )
}
