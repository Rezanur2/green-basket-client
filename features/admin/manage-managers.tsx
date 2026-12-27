"use client"

import { useContext, useEffect, useState } from "react"
import { PendingCountContext } from "@/features/dashboard/pending-count"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"
import {
  AlertCircle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Power,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react"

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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type ManagerStatus = "PENDING" | "ACTIVE" | "DEACTIVATED"
type StatusFilter = "ALL" | ManagerStatus

interface AssignedStoreSummary {
  id: string
  name: string
  slug: string
  isActive: boolean
}

interface AdminManager {
  id: string
  name: string
  email: string
  image: string | null
  role: "MANAGER"
  managerStatus: ManagerStatus
  assignedStoreId: string | null
  assignedStore: AssignedStoreSummary | null
}

interface ManagerMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  counts: {
    total: number
    pending: number
    active: number
    deactivated: number
  }
}

interface ActiveStoreOption {
  id: string
  name: string
}

const PAGE_SIZE = 8
const DEFAULT_META: ManagerMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
  counts: {
    total: 0,
    pending: 0,
    active: 0,
    deactivated: 0,
  },
}

const FILTERS = [
  { value: "ALL", label: "All managers" },
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "DEACTIVATED", label: "Deactivated" },
] as const

function getStatusBadge(status: ManagerStatus) {
  if (status === "ACTIVE") {
    return {
      label: "Active",
      badgeClass:
        "bg-[#E8F4E7] text-[#0C5935] dark:bg-primary/20 dark:text-accent",
      dotClass: "bg-[#16834A] dark:bg-accent",
    }
  }
  if (status === "PENDING") {
    return {
      label: "Pending",
      badgeClass:
        "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
      dotClass: "bg-amber-600 dark:bg-amber-400",
    }
  }
  return {
    label: "Deactivated",
    badgeClass: "bg-destructive/15 text-destructive",
    dotClass: "bg-destructive",
  }
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function ManageManagers() {
  const { beginReport, invalidate } = useContext(PendingCountContext)
  const router = useRouter()
  const reduceMotion = useReducedMotion()

  const [managers, setManagers] = useState<AdminManager[]>([])
  const [meta, setMeta] = useState<ManagerMeta>(DEFAULT_META)
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)

  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL")
  const [currentPage, setCurrentPage] = useState(1)

  // Status confirmation dialog state
  const [statusTarget, setStatusTarget] = useState<AdminManager | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  // Store assignment dialog state
  const [assignTarget, setAssignTarget] = useState<AdminManager | null>(null)
  const [selectedStoreId, setSelectedStoreId] = useState<string>("")
  const [activeStores, setActiveStores] = useState<ActiveStoreOption[]>([])
  const [loadingStores, setLoadingStores] = useState(false)
  const [storesError, setStoresError] = useState("")
  const [savingAssignment, setSavingAssignment] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let ignore = false

    async function loadManagers() {
      const report = beginReport()
      let pending: number | null = null
      setLoading(true)
      setError("")

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
        })
        if (debouncedSearch) params.set("search", debouncedSearch)
        if (statusFilter !== "ALL") params.set("managerStatus", statusFilter)

        const res = await fetch(`/api/v1/admin/managers?${params.toString()}`, {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        if (res.status === 403) {
          if (!ignore) {
            setError("You do not have permission to view store managers.")
          }
          return
        }

        if (!res.ok) {
          if (!ignore) {
            setError("Failed to load store managers. Please try again.")
          }
          return
        }

        const body = (await res.json()) as {
          success?: boolean
          data?: AdminManager[]
          meta?: ManagerMeta
        }

        if (!ignore) {
          setManagers(Array.isArray(body.data) ? body.data : [])
          if (body.meta) {
            if (body.success) pending = body.meta.counts?.pending ?? null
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
          report(pending)
          setLoading(false)
        }
      }
    }

    loadManagers()
    return () => {
      ignore = true
    }
  }, [reloadTick, debouncedSearch, statusFilter, currentPage, router, beginReport])

  async function loadAllActiveStores() {
    setLoadingStores(true)
    setStoresError("")

    try {
      const collected: ActiveStoreOption[] = []
      let page = 1
      let totalPages = 1

      do {
        const params = new URLSearchParams({
          isActive: "true",
          page: String(page),
          limit: "100",
        })
        const res = await fetch(`/api/v1/admin/stores?${params.toString()}`, {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        if (!res.ok) {
          setStoresError("Could not load active stores.")
          return
        }

        const body = (await res.json()) as {
          data?: ActiveStoreOption[]
          meta?: { totalPages?: number }
        }

        if (Array.isArray(body.data)) {
          for (const store of body.data) {
            collected.push({ id: store.id, name: store.name })
          }
        }
        totalPages = Math.max(1, body.meta?.totalPages ?? 1)
        page += 1
      } while (page <= totalPages)

      setActiveStores(collected)
    } catch {
      setStoresError("Unable to load active stores right now.")
    } finally {
      setLoadingStores(false)
    }
  }

  function handleOpenAssignDialog(manager: AdminManager) {
    setAssignTarget(manager)
    setSelectedStoreId(manager.assignedStoreId ?? "")
    void loadAllActiveStores()
  }

  async function handleSaveAssignment() {
    if (!assignTarget || savingAssignment) return

    const initialStoreId = assignTarget.assignedStoreId ?? ""
    const isUnassigning = selectedStoreId === "UNASSIGN"
    const isAssigningActive = activeStores.some((s) => s.id === selectedStoreId)

    if (
      (isUnassigning && !initialStoreId) ||
      (!isUnassigning && (!isAssigningActive || selectedStoreId === initialStoreId))
    ) {
      return
    }

    const nextStoreId = isUnassigning ? null : selectedStoreId

    setSavingAssignment(true)
    try {
      const res = await fetch(`/api/v1/admin/managers/${assignTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ assignedStoreId: nextStoreId }),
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
        toast.error("Could not update store assignment", {
          description: body.message || "Please try again.",
        })
        return
      }

      toast.success(
        nextStoreId ? "Store assigned" : "Store unassigned",
        {
          description: nextStoreId
            ? `${assignTarget.name} has been assigned to the selected store.`
            : `${assignTarget.name} has been unassigned from their store.`,
        }
      )
      setAssignTarget(null)
      setReloadTick((n) => n + 1)
    } catch {
      toast.error("Connection error", {
        description: "Unable to update store assignment right now.",
      })
    } finally {
      setSavingAssignment(false)
    }
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget || updatingStatus) return

    const nextStatus: ManagerStatus =
      statusTarget.managerStatus === "ACTIVE" ? "DEACTIVATED" : "ACTIVE"

    setUpdatingStatus(true)
    try {
      const res = await fetch(`/api/v1/admin/managers/${statusTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ managerStatus: nextStatus }),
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
        toast.error("Could not update manager status", {
          description: body.message || "Please try again.",
        })
        return
      }

      const activationDescription = !statusTarget.assignedStoreId
        ? `${statusTarget.name} is now active. Assign an active store before they can manage inventory.`
        : statusTarget.assignedStore && !statusTarget.assignedStore.isActive
          ? `${statusTarget.name} is now active, but their assigned store (${statusTarget.assignedStore.name}) is currently inactive.`
          : `${statusTarget.name} is now active and can access ${statusTarget.assignedStore?.name ?? "their assigned store"}.`

      toast.success(
        nextStatus === "ACTIVE" ? "Manager activated" : "Manager deactivated",
        {
          description:
            nextStatus === "ACTIVE"
              ? activationDescription
              : `${statusTarget.name} is deactivated. Their store assignment has been preserved.`,
        }
      )
      setStatusTarget(null)
      invalidate()
      setReloadTick((n) => n + 1)
    } catch {
      toast.error("Connection error", {
        description: "Unable to update manager status right now.",
      })
    } finally {
      setUpdatingStatus(false)
    }
  }

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: StatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleClearFilters() {
    setSearchQuery("")
    setDebouncedSearch("")
    setStatusFilter("ALL")
    setCurrentPage(1)
  }

  const showInitialSkeleton = loading && !hasLoaded
  const totalPages = Math.max(1, meta.totalPages)
  const safePage = Math.min(meta.page, totalPages)
  const showingFrom = meta.total === 0 ? 0 : (safePage - 1) * meta.limit + 1
  const showingTo = (safePage - 1) * meta.limit + managers.length
  const hasActiveFilters = Boolean(debouncedSearch || statusFilter !== "ALL")
  const initialAssignStoreId = assignTarget?.assignedStoreId ?? ""
  const hasValidAssignmentChange =
    selectedStoreId === "UNASSIGN"
      ? Boolean(initialAssignStoreId)
      : Boolean(
          selectedStoreId &&
            selectedStoreId !== initialAssignStoreId &&
            activeStores.some((s) => s.id === selectedStoreId)
        )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Store Managers
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve pending managers, toggle account status, and assign active stores.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setReloadTick((n) => n + 1)}
          disabled={loading || updatingStatus || savingAssignment}
          className="gap-2"
        >
          <RefreshCw
            className={`size-4 ${loading ? "motion-safe:animate-spin" : ""}`}
            aria-hidden="true"
          />
          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {showInitialSkeleton && (
        <div
          role="status"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
        >
          <span className="sr-only">Loading store managers</span>
          <div aria-hidden="true" className="motion-safe:animate-pulse">
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-3">
                {FILTERS.map(({ value }) => (
                  <div
                    key={value}
                    className="flex min-h-16 items-center justify-between rounded-xl border px-3 md:min-h-20"
                  >
                    <div className="h-3 w-1/2 rounded bg-muted" />
                    <div className="size-8 rounded-lg bg-muted" />
                  </div>
                ))}
              </div>
              <div className="h-10 max-w-md rounded-lg bg-muted" />
            </div>
            <div className="h-10 border-y bg-muted/60" />
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3 border-b px-5 py-4"
              >
                <div className="size-9 shrink-0 rounded-full bg-muted" />
                <div className="h-4 flex-1 rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!showInitialSkeleton && error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-card p-8 text-center"
        >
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
      )}

      {!showInitialSkeleton && !error && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.25,
            ease: "easeOut",
          }}
          className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
        >
          <div className="space-y-4 p-4 sm:p-5">
            <div
              role="group"
              aria-label="Filter by manager status"
              className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-3"
            >
              {FILTERS.map(({ value, label }) => {
                const selected = statusFilter === value
                const count =
                  value === "ALL"
                    ? meta.counts.total
                    : value === "PENDING"
                      ? meta.counts.pending
                      : value === "ACTIVE"
                        ? meta.counts.active
                        : meta.counts.deactivated

                return (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={selected}
                    onClick={() => handleStatusFilterChange(value)}
                    className={`flex min-h-16 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3 sm:text-sm md:min-h-20 ${selected ? "border-primary bg-[#E8F4E7] text-secondary dark:border-primary/70 dark:bg-primary/10 dark:text-primary" : "border-border hover:border-primary/50 hover:bg-muted"}`}
                  >
                    {label}
                    <span
                      className={`min-w-7 rounded-lg px-2 py-1 text-center text-base font-semibold tabular-nums sm:text-lg ${selected ? "bg-primary/10 dark:bg-primary/15" : "bg-muted text-foreground"}`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative max-w-md">
              <Search
                aria-hidden="true"
                className="absolute top-3 left-3 size-4 text-muted-foreground"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                aria-label="Search store managers by name or email"
                placeholder="Search managers by name or email"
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

          {!managers.length ? (
            <div role="status" className="border-t px-4 py-12 text-center">
              <BadgeCheck
                className="mx-auto mb-3 size-8 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="font-semibold">
                {hasActiveFilters
                  ? "No matching store managers"
                  : "No store managers yet"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your search query or status filter."
                  : "Registered or promoted Store Managers will appear here."}
              </p>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearFilters}
                  className="mt-3"
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  Store managers, status, and assigned stores
                </caption>
                <thead className="border-y bg-muted/60 text-xs">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold sm:px-5">
                      Manager
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 font-semibold xl:table-cell"
                    >
                      Email
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 font-semibold md:table-cell"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 font-semibold md:table-cell"
                    >
                      Assigned Store
                    </th>
                    <th
                      scope="col"
                      className="hidden px-5 py-3 text-right font-semibold md:table-cell"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y transition-opacity ${loading ? "opacity-60" : ""}`}
                >
                  {managers.map((manager) => {
                    const status = getStatusBadge(manager.managerStatus)
                    const isActive = manager.managerStatus === "ACTIVE"
                    const storeLabel = manager.assignedStore
                      ? manager.assignedStore.name
                      : manager.assignedStoreId
                        ? "Assigned store unavailable"
                        : "Unassigned"
                    const isInactiveAssignedStore = Boolean(
                      manager.assignedStore && !manager.assignedStore.isActive
                    )

                    return (
                      <tr
                        key={manager.id}
                        className="transition-colors hover:bg-muted/35"
                      >
                        <td className="px-4 py-3.5 sm:px-5">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 shrink-0">
                              <AvatarImage
                                src={manager.image || undefined}
                                alt=""
                              />
                              <AvatarFallback className="bg-primary/10 text-secondary dark:text-primary">
                                {getInitials(manager.name) || "M"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {manager.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground xl:hidden">
                                {manager.email}
                              </p>
                            </div>
                          </div>

                          {/* Mobile summary & actions */}
                          <div className="mt-3 space-y-2.5 md:hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${status.badgeClass}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`size-1.5 rounded-full ${status.dotClass}`}
                                />
                                {status.label}
                              </span>
                              <span className="text-muted-foreground">
                                {storeLabel}
                                {isInactiveAssignedStore && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                    Inactive store
                                  </span>
                                )}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenAssignDialog(manager)}
                                className="h-8 gap-1.5 text-xs"
                              >
                                <Store className="size-3.5" aria-hidden="true" />
                                {manager.assignedStoreId
                                  ? "Change store"
                                  : "Assign store"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setStatusTarget(manager)}
                                className="h-8 gap-1.5 text-xs"
                              >
                                <Power className="size-3.5" aria-hidden="true" />
                                {isActive
                                  ? "Deactivate"
                                  : manager.managerStatus === "PENDING"
                                    ? "Approve"
                                    : "Activate"}
                              </Button>
                            </div>
                          </div>
                        </td>

                        <td className="hidden px-3 text-muted-foreground xl:table-cell">
                          {manager.email}
                        </td>

                        <td className="hidden px-3 md:table-cell">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.badgeClass}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${status.dotClass}`}
                            />
                            {status.label}
                          </span>
                        </td>

                        <td className="hidden px-3 md:table-cell">
                          {manager.assignedStore ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium">
                                {manager.assignedStore.name}
                              </span>
                              {!manager.assignedStore.isActive && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                  Inactive
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Unassigned
                            </span>
                          )}
                        </td>

                        <td className="hidden px-5 py-3.5 text-right md:table-cell">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenAssignDialog(manager)}
                              className="h-8 gap-1.5 text-xs"
                            >
                              <Store className="size-3.5" aria-hidden="true" />
                              {manager.assignedStoreId
                                ? "Change store"
                                : "Assign store"}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setStatusTarget(manager)}
                              className="h-8 gap-1.5 text-xs"
                            >
                              <Power className="size-3.5" aria-hidden="true" />
                              {isActive
                                ? "Deactivate"
                                : manager.managerStatus === "PENDING"
                                  ? "Approve"
                                  : "Activate"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm sm:px-5">
            <p role="status" className="text-muted-foreground tabular-nums">
              Showing {showingFrom}–{showingTo} of {meta.total}{" "}
              {meta.total === 1 ? "manager" : "managers"}
            </p>
            <nav aria-label="Manager pages" className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1 || loading}
                onClick={() => setCurrentPage(safePage - 1)}
                className="h-8 gap-1 px-2.5 text-xs"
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
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Button>
            </nav>
          </div>
        </motion.section>
      )}

      {/* Store Assignment Dialog */}
      <Dialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open && !savingAssignment) setAssignTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold tracking-tight">
              {assignTarget?.assignedStoreId ? "Change Store" : "Assign Store"}
            </DialogTitle>
            <DialogDescription>
              Select an active grocery store for {assignTarget?.name}. Each
              manager can be assigned to one store at a time.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Current assignment: </span>
              <span className="font-semibold text-foreground">
                {assignTarget?.assignedStore
                  ? assignTarget.assignedStore.isActive
                    ? assignTarget.assignedStore.name
                    : `${assignTarget.assignedStore.name} (Inactive)`
                  : "Unassigned"}
              </span>
            </div>

            <Label htmlFor="assign-store-select">Active Store</Label>
            {storesError ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-xs text-destructive">
                <span>{storesError}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadAllActiveStores()}
                  className="h-7 text-xs"
                >
                  Retry
                </Button>
              </div>
            ) : (
              <Select
                value={selectedStoreId}
                disabled={loadingStores}
                onValueChange={(value) => {
                  if (value) setSelectedStoreId(value)
                }}
              >
                <SelectTrigger
                  id="assign-store-select"
                  className="h-10! w-full"
                >
                  <SelectValue>
                    {loadingStores ? (
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        Loading active stores...
                      </span>
                    ) : selectedStoreId === "UNASSIGN" ? (
                      "Unassign (remove store)"
                    ) : !selectedStoreId ? (
                      "Select an active store"
                    ) : (
                      (activeStores.find((s) => s.id === selectedStoreId)
                        ?.name ??
                      (assignTarget?.assignedStore &&
                      !assignTarget.assignedStore.isActive &&
                      assignTarget.assignedStore.id === selectedStoreId
                        ? `${assignTarget.assignedStore.name} (Inactive)`
                        : "Select an active store"))
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  {Boolean(initialAssignStoreId) && (
                    <SelectItem value="UNASSIGN">
                      Unassign (remove store)
                    </SelectItem>
                  )}
                  {activeStores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <DialogFooter className="gap-2">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10"
                  disabled={savingAssignment}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="button"
              onClick={handleSaveAssignment}
              disabled={
                savingAssignment ||
                loadingStores ||
                Boolean(storesError) ||
                !hasValidAssignmentChange
              }
              className="h-10"
            >
              {savingAssignment ? "Saving..." : "Save assignment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open && !updatingStatus) setStatusTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.managerStatus === "ACTIVE"
                ? `Deactivate ${statusTarget.name}?`
                : statusTarget?.managerStatus === "PENDING"
                  ? `Approve ${statusTarget.name}?`
                  : `Activate ${statusTarget?.name ?? "manager"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.managerStatus === "ACTIVE"
                ? "Deactivating this manager immediately blocks access to store inventory and order operations. Their existing store assignment will be preserved."
                : "Activating this manager allows them to access store operations once an active store is assigned."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingStatus}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant={
                statusTarget?.managerStatus === "ACTIVE"
                  ? "destructive"
                  : "default"
              }
              disabled={updatingStatus}
              onClick={handleConfirmStatusChange}
            >
              {updatingStatus
                ? "Updating..."
                : statusTarget?.managerStatus === "ACTIVE"
                  ? "Deactivate manager"
                  : statusTarget?.managerStatus === "PENDING"
                    ? "Approve manager"
                    : "Activate manager"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
