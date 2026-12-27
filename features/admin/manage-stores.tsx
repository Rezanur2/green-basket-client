"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Eye,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  StoreDetailsDialog,
  type StoreDetailsEntry,
} from "./store-details-dialog"
import { StoreDialog } from "./store-dialog"

type StatusFilter = "all" | "true" | "false"

type StoreEntry = StoreDetailsEntry

interface StoreMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  counts: {
    total: number
    active: number
    inactive: number
  }
}

const PAGE_SIZE = 8
const DEFAULT_META: StoreMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
  counts: {
    total: 0,
    active: 0,
    inactive: 0,
  },
}

export function ManageStores() {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const [stores, setStores] = useState<StoreEntry[]>([])
  const [meta, setMeta] = useState<StoreMeta>(DEFAULT_META)
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [detailsTarget, setDetailsTarget] = useState<StoreEntry | null>(null)
  const [statusTarget, setStatusTarget] = useState<StoreEntry | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let ignore = false

    async function loadStores() {
      setLoading(true)
      setError("")

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
        })
        if (debouncedSearch) params.set("search", debouncedSearch)
        if (statusFilter !== "all") params.set("isActive", statusFilter)

        const res = await fetch(`/api/v1/admin/stores?${params.toString()}`, {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        if (res.status === 403) {
          if (!ignore) {
            setError("You do not have permission to view stores.")
          }
          return
        }

        if (!res.ok) {
          if (!ignore) {
            setError("Failed to load stores. Please try again.")
          }
          return
        }

        const body = (await res.json()) as {
          success?: boolean
          data?: StoreEntry[]
          meta?: StoreMeta
        }

        if (!ignore) {
          setStores(Array.isArray(body.data) ? body.data : [])
          if (body.meta) {
            setMeta(body.meta)
            const validTotalPages = Math.max(1, body.meta.totalPages)
            if (currentPage > validTotalPages) {
              setCurrentPage(validTotalPages)
            }
          }
          setHasLoaded(true)
        }
      } catch {
        if (!ignore) {
          setError("Unable to reach the server. Please try again.")
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadStores()
    return () => {
      ignore = true
    }
  }, [reloadTick, debouncedSearch, statusFilter, currentPage, router])

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  function handleStatusChange(value: StatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleClearFilters() {
    setSearchQuery("")
    setDebouncedSearch("")
    setStatusFilter("all")
    setCurrentPage(1)
  }

  function handleStoreCreated() {
    setSearchQuery("")
    setDebouncedSearch("")
    setStatusFilter("all")
    setCurrentPage(1)
    setReloadTick((n) => n + 1)
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget || updatingStatus) return

    const nextActive = !statusTarget.isActive
    setUpdatingStatus(true)
    try {
      const res = await fetch(`/api/v1/admin/stores/${statusTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: nextActive }),
      })

      if (res.status === 401) {
        router.replace("/login")
        return
      }

      const body = (await res.json()) as {
        success?: boolean
        message?: string
      }

      if (!res.ok) {
        toast.error("Could not update store status", {
          description: body.message || "Please try again.",
        })
        return
      }

      toast.success(
        nextActive ? "Store activated" : "Store deactivated",
        {
          description: nextActive
            ? `${statusTarget.name} is now active for customers and assigned managers.`
            : `${statusTarget.name} is now inactive. Products, orders, and manager assignments are preserved.`,
        }
      )
      setStatusTarget(null)
      setReloadTick((n) => n + 1)
    } catch {
      toast.error("Connection error", {
        description: "Unable to update store status right now.",
      })
    } finally {
      setUpdatingStatus(false)
    }
  }

  const showInitialSkeleton = loading && !hasLoaded
  const totalPages = Math.max(1, meta.totalPages)
  const safePage = Math.min(meta.page, totalPages)
  const showingFrom = meta.total === 0 ? 0 : (safePage - 1) * meta.limit + 1
  const showingTo = (safePage - 1) * meta.limit + stores.length
  const hasActiveFilters = Boolean(debouncedSearch || statusFilter !== "all")

  const summaries = [
    { value: "all", label: "Total Stores", count: meta.counts.total, icon: Store },
    { value: "true", label: "Active", count: meta.counts.active, icon: CircleCheck },
    { value: "false", label: "Inactive", count: meta.counts.inactive, icon: CirclePause },
  ] as const

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Stores
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add stores, edit details and manage store status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => setReloadTick((n) => n + 1)}
            className="h-10 gap-2"
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "motion-safe:animate-spin" : undefined}
            />
            Refresh
          </Button>
          <StoreDialog onCreated={handleStoreCreated} />
        </div>
      </header>

      <motion.section
        aria-label="Store directory"
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        <div className="space-y-4 p-4 sm:p-5">
          <div
            role="group"
            aria-label="Filter by status"
            className="grid grid-cols-3 gap-2 xl:gap-4"
          >
            {summaries.map(({ value, label, count, icon: Icon }) => {
              const selected = statusFilter === value
              return (
                <motion.button
                  type="button"
                  key={value}
                  aria-pressed={selected}
                  onClick={() => handleStatusChange(selected ? "all" : value)}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className={`flex min-h-20 items-center justify-center gap-1 rounded-xl border px-1 py-3 text-center transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:min-h-24 sm:gap-2 sm:px-2 xl:justify-start xl:gap-3 xl:px-4 xl:text-left ${
                    selected
                      ? "border-primary bg-[#E8F4E7] text-secondary dark:bg-primary/10 dark:text-primary"
                      : "border-border bg-background hover:bg-primary/5"
                  }`}
                >
                  <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-secondary md:grid dark:text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                      {hasLoaded ? count : "—"}
                    </span>
                    <span className="text-xs font-medium sm:text-sm">{label}</span>
                  </span>
                </motion.button>
              )
            })}
          </div>
          <div className="relative min-w-0">
            <Search
              aria-hidden="true"
              className="absolute top-3 left-3 size-4 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search stores"
              placeholder="Search by name or address"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="h-10 pr-9 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => handleSearchChange("")}
                className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
        <div className="hidden grid-cols-[1.3fr_1.2fr_1fr_6rem_11rem] gap-3 border-y bg-muted/60 px-5 py-3 text-xs font-semibold xl:grid">
          <span>Store</span>
          <span>Address</span>
          <span>Phone</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>
        {showInitialSkeleton ? (
          <div role="status" className="divide-y">
            <span className="sr-only">Loading stores</span>
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-4">
                <div className="size-10 shrink-0 animate-pulse rounded-lg bg-muted" />
                <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="border-t px-5 py-12 text-center xl:border-t-0">
            <AlertCircle
              className="mx-auto size-8 text-destructive"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReloadTick((n) => n + 1)}
              className="mt-4 h-9 gap-2"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : stores.length ? (
          <ul
            className={`motion-safe:transition-opacity max-xl:space-y-3 max-xl:px-3 max-xl:pb-4 sm:max-xl:px-5 xl:divide-y ${loading ? "opacity-80" : ""}`}
          >
            {stores.map((store) => (
              <li
                key={store.id}
                className="grid grid-cols-[1fr_auto] items-center gap-3 p-4 text-sm wrap-anywhere max-xl:rounded-xl max-xl:border max-xl:bg-card max-xl:shadow-xs sm:p-5 xl:grid-cols-[1.3fr_1.2fr_1fr_6rem_11rem]"
              >
                <div className="flex items-start gap-3">
                  <Avatar className="size-10 shrink-0 rounded-lg">
                    <AvatarImage
                      src={store.logoUrl || undefined}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                    <AvatarFallback>
                      <Store aria-hidden="true" className="size-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold">{store.name}</p>
                    <button
                      type="button"
                      onClick={() => setDetailsTarget(store)}
                      className="mt-0.5 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-secondary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-accent"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>View details</span>
                    </button>
                  </div>
                </div>
                <span className="max-xl:col-span-2 max-xl:flex max-xl:gap-2 max-xl:text-muted-foreground">
                  <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 xl:hidden" />
                  {store.address || "—"}
                </span>
                <span className="max-xl:col-span-2 max-xl:flex max-xl:gap-2 max-xl:text-muted-foreground">
                  <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 xl:hidden" />
                  {store.phone || "—"}
                </span>
                <span
                  className={`max-xl:col-start-2 max-xl:row-start-1 max-xl:rounded-full max-xl:px-2.5 max-xl:py-1 max-xl:text-xs ${
                    store.isActive
                      ? "font-medium text-secondary max-xl:bg-primary/10 dark:text-primary"
                      : "text-muted-foreground max-xl:bg-muted max-xl:font-medium"
                  }`}
                >
                  {store.isActive ? "Active" : "Inactive"}
                </span>
                <div className="grid grid-cols-2 gap-2 max-xl:col-span-2 max-xl:[&>button]:h-10 max-xl:[&>button]:px-1 xl:flex xl:justify-end">
                  <StoreDialog
                    store={store}
                    onUpdated={() => setReloadTick((n) => n + 1)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={updatingStatus}
                    onClick={() => setStatusTarget(store)}
                    className={
                      store.isActive
                        ? "max-xl:border-destructive/30 max-xl:text-destructive max-xl:hover:bg-destructive/10 max-xl:hover:text-destructive"
                        : "max-xl:border-primary/30 max-xl:text-secondary max-xl:hover:bg-primary/10 max-xl:hover:text-secondary dark:max-xl:text-primary dark:max-xl:hover:text-primary"
                    }
                  >
                    <Power aria-hidden="true" />
                    {store.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center border-t px-5 py-12 text-center sm:py-16 xl:border-0">
            <div className="mb-5 grid size-16 -rotate-6 place-items-center rounded-2xl border border-primary/15 bg-primary/10 text-secondary dark:text-primary">
              <Store
                className="size-8 rotate-6"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </div>
            <h3 className="text-lg font-semibold tracking-tight">
              {hasActiveFilters ? "No matching stores" : "No stores yet"}
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              {hasActiveFilters
                ? "Try adjusting your search query or status filter."
                : "Click Add Store above to create your first grocery store."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="mt-4"
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
        {!showInitialSkeleton && !error && (
          <div className="flex flex-col items-center justify-between gap-3 border-t px-3 py-4 text-sm sm:flex-row sm:px-5">
            <p role="status" className="text-muted-foreground tabular-nums">
              Showing {showingFrom}–{showingTo} of {meta.total}{" "}
              {meta.total === 1 ? "store" : "stores"}
            </p>
            <nav aria-label="Store pages" className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1 || loading}
                onClick={() => setCurrentPage(safePage - 1)}
                className="h-10 gap-1 px-2.5 text-xs sm:h-9 sm:text-sm"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <span className="text-xs tabular-nums">
                {safePage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages || loading}
                onClick={() => setCurrentPage(safePage + 1)}
                className="h-10 gap-1 px-2.5 text-xs sm:h-9 sm:text-sm"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Button>
            </nav>
          </div>
        )}
      </motion.section>

      <StoreDetailsDialog
        store={detailsTarget}
        onOpenChange={(open) => {
          if (!open) setDetailsTarget(null)
        }}
      />

      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open && !updatingStatus) setStatusTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.isActive
                ? `Deactivate ${statusTarget.name}?`
                : `Activate ${statusTarget?.name ?? "store"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.isActive
                ? "Deactivating this store blocks new customer orders and prevents assigned managers from adding, editing, or deleting products. Existing products, orders, manager accounts, and store assignments are preserved."
                : "Reactivating this store makes it available again for customer orders and restores product management access for active assigned managers."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingStatus}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant={statusTarget?.isActive ? "destructive" : "default"}
              disabled={updatingStatus}
              onClick={handleConfirmStatusChange}
            >
              {updatingStatus
                ? "Updating..."
                : statusTarget?.isActive
                  ? "Deactivate store"
                  : "Activate store"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
