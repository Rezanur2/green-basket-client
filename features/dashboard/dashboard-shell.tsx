"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  AlertCircle,
  Clock,
  Lock,
  X,
  Menu,
  RefreshCw,
  ShieldAlert,
  Store,
  type LucideIcon,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { getDashboardHref } from "@/lib/dashboard-href"
import { Logo } from "@/components/shared/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { CartButton } from "@/features/cart/cart-button"
import Userinfo from "@/components/shared/Userinfo"
import { DashboardSidebarFooter } from "@/features/dashboard/dashboard-sidebar-footer"
import { DashboardSkeleton } from "@/features/dashboard/dashboard-skeleton"
import { PendingCountContext, PendingCountProvider } from "./pending-count"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export interface DashboardNavItem {
  href: string
  label: string
  icon: LucideIcon
  enabled: boolean
}

const sidebarTitleClass =
  "font-sans text-lg font-semibold not-italic tracking-tight text-[#0C5935] dark:text-[#F8FAF5]"

const sidebarTitles = {
  ADMIN: "Admin Panel",
  CUSTOMER: "My Account",
  MANAGER: "Store Management",
}

interface DashboardShellProps {
  badgeLabel: string
  homeHref: string
  allowedRole: "CUSTOMER" | "MANAGER" | "ADMIN"
  navLinks: DashboardNavItem[]
  children: ReactNode
}

function isManagerOrdersPath(pathname: string) {
  return (
    pathname === "/dashboard/manager/orders" ||
    pathname.startsWith("/dashboard/manager/orders/")
  )
}

function DashboardNavList({
  links,
  collapsed = false,
  pathname,
  homeHref,
  storeLockReason,
  allowExistingOrderFulfillment = false,
  onNavigate,
}: {
  links: DashboardNavItem[]
  collapsed?: boolean
  pathname: string
  homeHref: string
  storeLockReason?: string
  allowExistingOrderFulfillment?: boolean
  onNavigate?: () => void
}) {
  const { count } = useContext(PendingCountContext)
  return (
    <nav
      aria-label="Dashboard navigation"
      className="flex flex-col gap-1 overflow-x-clip"
    >
      {links.map((item) => {
        const Icon = item.icon
        const isActive =
          pathname === item.href ||
          (item.href !== homeHref && pathname.startsWith(`${item.href}/`))
        const isOverview = item.href === homeHref

        if (
          storeLockReason &&
          !isOverview &&
          !(
            allowExistingOrderFulfillment &&
            item.href === "/dashboard/manager/orders"
          )
        ) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              aria-label={`${item.label}. ${storeLockReason}`}
              title={storeLockReason}
              className="flex cursor-not-allowed items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#536753]/80 dark:text-muted-foreground/80"
            >
              <span className="flex items-center gap-3">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span data-sidebar-label>{item.label}</span>
              </span>
              <Lock
                data-sidebar-label
                className="size-3.5 shrink-0 opacity-80"
                aria-hidden="true"
              />
            </span>
          )
        }

        if (!item.enabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              title={item.label + " (coming soon)"}
              className="flex cursor-not-allowed items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#536753] dark:text-muted-foreground"
            >
              <span className="flex items-center gap-3">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span data-sidebar-label>{item.label}</span>
              </span>
              <span
                data-sidebar-label
                className="shrink-0 rounded-md bg-black/5 px-1.5 py-0.5 text-[11px] font-medium dark:bg-white/10"
              >
                Soon
              </span>
            </span>
          )
        }

        const pendingItem =
          item.href === "/dashboard/manager/orders"
            ? "order"
            : item.href === "/dashboard/admin/managers"
              ? "approval"
              : null
        const badgeCount = pendingItem ? count : null
        const badgeLabel = badgeCount
          ? `${item.label}, ${badgeCount} pending ${pendingItem}${badgeCount === 1 ? "" : "s"}`
          : undefined

        return (
          <Link
            key={item.href}
            title={badgeLabel ?? item.label}
            aria-label={badgeLabel}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "relative flex items-center gap-3 rounded-lg bg-[#0C5935] px-3 py-2.5 text-sm font-semibold text-white shadow-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring dark:bg-[#0C5935] dark:text-white"
                : "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#16351F] transition-colors hover:bg-[#D6ECD8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring dark:text-[#E2F0E5] dark:hover:bg-[#1A3525]"
            }
          >
            <Icon
              className={
                isActive
                  ? "size-4 shrink-0 text-[#C6EF65] dark:text-[#C6EF65]"
                  : "size-4 shrink-0 text-[#3F634A] dark:text-[#9FC2AA]"
              }
              aria-hidden="true"
            />
            <span data-sidebar-label>{item.label}</span>
            {badgeCount !== null && (
              <span
                aria-hidden="true"
                className={`absolute grid place-items-center rounded-full font-semibold tabular-nums ${
                  collapsed
                    ? "top-0 right-0 h-3 min-w-3.5 px-1 text-[10px] leading-none"
                    : "right-3 h-5 min-w-5 px-1.5 text-xs"
                } ${isActive ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"}`}
              >
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

function StatusGateCard({
  icon: Icon,
  title,
  description,
  tone = "neutral",
  onCheckAssignment,
}: {
  icon: LucideIcon
  title: string
  description: string
  tone?: "neutral" | "danger"
  onCheckAssignment?: () => void
}) {
  return (
    <div className="mx-auto my-8 max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
      <div
        className={
          tone === "danger"
            ? "mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
            : "mx-auto flex size-12 items-center justify-center rounded-full bg-[#E8F4E7] text-primary dark:bg-muted dark:text-accent"
        }
      >
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex justify-center">
        {onCheckAssignment ? (
          <Button type="button" className="h-10 gap-2 px-4" onClick={onCheckAssignment}>
            <RefreshCw aria-hidden="true" />
            Check Assignment
          </Button>
        ) : (
          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className: "h-10 px-4",
            })}
          >
            Back to Home
          </Link>
        )}
      </div>
    </div>
  )
}

export interface LiveUserProfile {
  id: string
  name: string
  email: string
  image: string | null
  phone: string
  address: string
  role: string
  managerStatus: string | null
  assignedStoreId: string | null
  assignedStore: {
    id: string
    name: string
    slug: string
    isActive: boolean
  } | null
}

export const AssignedStoreContext = createContext<LiveUserProfile["assignedStore"]>(null)
export const ProfileContext = createContext<{
  profile: LiveUserProfile
  onSaved: (profile: LiveUserProfile) => void
} | null>(null)

function subscribeWideScreen(callback: () => void) {
  const media = window.matchMedia("(min-width: 1536px)")
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}

function getWideScreenSnapshot() {
  return window.matchMedia("(min-width: 1536px)").matches
}

function getServerSnapshot() {
  return false
}

export function DashboardShell({
  badgeLabel,
  homeHref,
  allowedRole,
  navLinks,
  children,
}: DashboardShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const isWideScreen = useSyncExternalStore(
    subscribeWideScreen,
    getWideScreenSnapshot,
    getServerSnapshot
  )
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null)
  const sidebarOpen = sidebarOverride ?? isWideScreen
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: session, isPending, isRefetching } = authClient.useSession()
  const user = session?.user
  const [liveProfile, setLiveProfile] = useState<LiveUserProfile | null>(null)
  const [verifiedRequest, setVerifiedRequest] = useState("")
  const [profileError, setProfileError] = useState("")
  const [profileTick, setProfileTick] = useState(0)
  const profileRequest = `${user?.id}:${pathname}:${profileTick}`
  const loadingProfile = verifiedRequest !== profileRequest

  useEffect(() => {
    if (!isPending && !isRefetching && !user) {
      const nextPath = pathname + window.location.search + window.location.hash
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`)
    }
  }, [isPending, isRefetching, user, router, pathname])

  useEffect(() => {
    if (!user?.id) return

    let ignore = false

    async function loadLiveProfile() {
      try {
        const res = await fetch("/api/v1/users/me", {
          credentials: "include",
          cache: "no-store",
        })
        if (ignore) return
        if (res.status === 401) {
          setLiveProfile(null)
          router.replace(
            `/login?next=${encodeURIComponent(pathname + window.location.search)}`
          )
          return
        }
        if (!res.ok) {
          setProfileError(
            "Unable to verify your dashboard permissions. Please try again."
          )
          return
        }
        const body = (await res.json()) as { data?: LiveUserProfile }
        if (!ignore && body.data && body.data.id === user?.id) {
          setProfileError("")
          setLiveProfile(body.data)
        } else if (!ignore) {
          setProfileError("Unable to verify your account profile.")
        }
      } catch {
        if (!ignore) {
          setProfileError(
            "Unable to reach the server to verify your permissions."
          )
        }
      } finally {
        if (!ignore) {
          setVerifiedRequest(profileRequest)
        }
      }
    }

    void loadLiveProfile()
    return () => {
      ignore = true
    }
  }, [user?.id, pathname, profileRequest, router])

  const activeProfile =
    user?.id && liveProfile?.id === user.id ? liveProfile : null

  if (isPending || !user || loadingProfile) {
    return <DashboardSkeleton sidebarOpen={sidebarOpen} />
  }

  if (profileError) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
        <div
          role="alert"
          className="max-w-md rounded-xl border border-destructive/30 bg-card p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold">
            Verification Failed
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{profileError}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              type="button"
              onClick={() => setProfileTick((n) => n + 1)}
              className="h-10 gap-2 px-4"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry
            </Button>
            <Link
              href="/"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-4",
              })}
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!activeProfile) {
    return <DashboardSkeleton sidebarOpen={sidebarOpen} />
  }

  const userRole = activeProfile.role
  if (userRole !== allowedRole) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
        <div className="max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {allowedRole === "ADMIN"
              ? "You do not have administrator permissions to view this page."
              : "You do not have permission to view this dashboard."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={getDashboardHref(userRole)}
              className={buttonVariants({ className: "h-10 px-4" })}
            >
              My Dashboard
            </Link>
            <Link
              href="/"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-4",
              })}
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  let blockedContent: ReactNode = null
  const profileHref = `${homeHref}/profile`
  const isProfile = pathname === profileHref
  let storeLockReason: string | undefined
  let allowExistingOrderFulfillment = false

  if (allowedRole === "MANAGER") {
    const managerStatus = activeProfile.managerStatus
    const assignedStoreId = activeProfile.assignedStoreId
    const assignedStore = activeProfile.assignedStore

    if (managerStatus === "DEACTIVATED") {
      blockedContent = (
        <StatusGateCard
          icon={ShieldAlert}
          tone="danger"
          title="Account Deactivated"
          description="Your Store Manager account has been deactivated by an administrator. Store operations are disabled."
        />
      )
    } else if (managerStatus !== "ACTIVE") {
      storeLockReason = "Unavailable until your account is approved"
      if (!isProfile || managerStatus !== "PENDING") {
        blockedContent = (
          <StatusGateCard
            icon={Clock}
            title="Approval Pending"
            description="Your Store Manager account is awaiting administrator approval. Once approved and assigned to a store, your tools will unlock."
          />
        )
      }
    } else if (!assignedStoreId || !assignedStore) {
      storeLockReason = "Unavailable until a store is assigned"
      if (!isProfile) {
        blockedContent = (
          <StatusGateCard
            icon={Store}
            title="Awaiting Store Assignment"
            description="Your Store Manager account is active, but no grocery store has been assigned to you yet."
            onCheckAssignment={() => setProfileTick((n) => n + 1)}
          />
        )
      }
    } else if (!assignedStore.isActive) {
      allowExistingOrderFulfillment = true
      storeLockReason = "Unavailable while your assigned store is inactive"
      if (!isProfile && !isManagerOrdersPath(pathname)) {
        blockedContent = (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#E8F4E7] text-[#0C5935] dark:bg-muted dark:text-accent">
                  <Store className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Assigned Store
                  </p>
                  <p className="font-semibold text-foreground">
                    {assignedStore.name}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                <span
                  className="size-1.5 rounded-full bg-amber-600 dark:bg-amber-400"
                  aria-hidden="true"
                />
                Inactive
              </span>
            </div>

            <StatusGateCard
              icon={Store}
              title="Store Inactive"
              description={`Your assigned store (${assignedStore.name}) is currently inactive. Store operations are paused until an administrator reactivates it.`}
            />
          </div>
        )
      }
    }
  }

  const showSidebar = !blockedContent || !!storeLockReason

  const dashboard = (
    <div className="flex min-h-svh flex-col bg-[#F8FAF5] text-foreground dark:bg-[#09150E]">
      <header className="sticky top-0 z-40 border-b border-[#CBE5D4] bg-[#E0F3E6]/95 backdrop-blur-sm dark:border-[#1E3B29] dark:bg-[#0D1E14]/95">
        <div className="flex h-16 items-center justify-between gap-1.5 px-2.5 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-1.5 min-[375px]:gap-2 sm:gap-2.5">
            {showSidebar && (
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  aria-label="Open dashboard navigation"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-secondary/15 text-secondary transition-colors hover:border-secondary/30 hover:bg-[#CBE8D2] hover:text-secondary active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-10 lg:hidden dark:border-border dark:text-accent dark:hover:border-accent/40 dark:hover:bg-muted dark:hover:text-accent"
                >
                  <Menu className="size-4.5 sm:size-5" aria-hidden="true" />
                </SheetTrigger>

                <SheetContent className="right-auto left-0 overflow-y-auto border-r border-l-0 border-[#D1E5D2] bg-[#E8F4E7] data-ending-style:-translate-x-full data-starting-style:-translate-x-full dark:border-[#1E3B29] dark:bg-[#112419]">
                  <SheetHeader>
                    <SheetTitle className={sidebarTitleClass}>
                      {sidebarTitles[allowedRole]}
                    </SheetTitle>
                  </SheetHeader>

                  <div className="my-4 min-h-0 flex-1 overflow-y-auto">
                    <DashboardNavList
                      links={navLinks}
                      pathname={pathname}
                      homeHref={homeHref}
                      storeLockReason={storeLockReason}
                      allowExistingOrderFulfillment={allowExistingOrderFulfillment}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </div>

                  <DashboardSidebarFooter
                    profileHref={profileHref}
                    isProfile={isProfile}
                    user={{
                      name: activeProfile.name,
                      email: activeProfile.email,
                      image: activeProfile.image,
                    }}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </SheetContent>
              </Sheet>
            )}

            <Link
              href={homeHref}
              aria-label="GreenBasket dashboard"
              className="flex items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Logo
                className={`max-[374px]:gap-1.5 max-[374px]:[&_svg]:size-7.5 max-[374px]:[&>span]:text-base ${userRole === "CUSTOMER" ? "max-[359px]:[&>span]:hidden" : ""}`}
              />
            </Link>

            <span className="hidden rounded-md bg-[#0C5935] px-2 py-0.5 text-xs font-semibold text-[#C6EF65] sm:inline-block dark:bg-[#16834A]/30 dark:text-[#C6EF65]">
              {badgeLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 max-sm:[&_a]:h-9 max-sm:[&_a]:px-1.5 max-sm:[&_button[aria-haspopup='menu']]:size-9">
            {userRole === "CUSTOMER" && <CartButton href="/dashboard/customer/cart" />}
            <ThemeToggle />
            <Userinfo
              variant="desktop"
              dashboard
              customerDashboard={userRole === "CUSTOMER"}
            />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {showSidebar && (
          <aside
            id="dashboard-sidebar"
            aria-label={badgeLabel + " sidebar"}
            data-collapsed={!sidebarOpen}
            className="sticky top-16 hidden h-[calc(100svh-4rem)] w-64 shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r border-[#D1E5D2] bg-[#E8F4E7] px-4 py-2.5 whitespace-nowrap transition-[width] duration-300 ease-in-out **:data-sidebar-label:transition-opacity **:data-sidebar-label:delay-150 **:data-sidebar-label:duration-150 data-[collapsed=true]:w-18.5 data-[collapsed=true]:**:data-sidebar-label:opacity-0 data-[collapsed=true]:**:data-sidebar-label:delay-0 motion-reduce:transition-none motion-reduce:**:data-sidebar-label:transition-none lg:flex dark:border-[#1E3B29] dark:bg-[#112419]"
          >
            <div className="mb-2 flex items-center border-b border-[#D1E5D2] pb-2 dark:border-[#1E3B29]">
              <span
                data-sidebar-label
                className={`${sidebarTitleClass} min-w-0 flex-1 overflow-hidden indent-3`}
              >
                {sidebarTitles[allowedRole]}
              </span>
              <button
                type="button"
                aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                aria-controls="dashboard-sidebar"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOverride(!sidebarOpen)}
                className="grid size-10 shrink-0 place-items-center rounded-lg transition-colors hover:bg-[#D6ECD8] focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-[#1A3525]"
              >
                {sidebarOpen ? (
                  <X className="size-5" aria-hidden="true" />
                ) : (
                  <Menu className="size-5" aria-hidden="true" />
                )}
              </button>
            </div>
            <div className={`mb-2 min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${sidebarOpen ? "" : "-mr-4 [&>nav]:w-10"}`}>
              <DashboardNavList
                links={navLinks}
                collapsed={!sidebarOpen}
                pathname={pathname}
                homeHref={homeHref}
                storeLockReason={storeLockReason}
                allowExistingOrderFulfillment={allowExistingOrderFulfillment}
              />
            </div>
            <DashboardSidebarFooter
              profileHref={profileHref}
              isProfile={isProfile}
              collapsed={!sidebarOpen}
              user={{
                name: activeProfile.name,
                email: activeProfile.email,
                image: activeProfile.image,
              }}
            />
          </aside>
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {blockedContent ?? (
            <AssignedStoreContext.Provider value={activeProfile.assignedStore}>
              <ProfileContext.Provider value={{ profile: activeProfile, onSaved: setLiveProfile }}>
                {children}
              </ProfileContext.Provider>
            </AssignedStoreContext.Provider>
          )}
        </main>
      </div>
    </div>
  )

  return (
    <PendingCountProvider
      key={`${activeProfile.id}:${userRole}:${activeProfile.managerStatus}:${activeProfile.assignedStoreId}`}
      profile={activeProfile}
    >
      {dashboard}
    </PendingCountProvider>
  )
}
