"use client"

import { useContext, useEffect, useState } from "react"
import { PendingCountContext } from "@/features/dashboard/pending-count"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Users,
  Store,
  UsersRound,
  ShieldCheck,
  X,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type UserRole = "CUSTOMER" | "MANAGER" | "ADMIN"
type RoleFilter = "ALL" | UserRole
type SortOrder = "asc" | "desc"
type ManagerStatus = "PENDING" | "ACTIVE" | "DEACTIVATED" | null

interface AdminUser {
  id: string
  name: string
  email: string
  image: string | null
  role: UserRole
  managerStatus: ManagerStatus
  assignedStoreId: string | null
}

interface UserMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  counts: {
    customers: number
    managers: number
    admins: number
  }
}

const DEFAULT_META: UserMeta = {
  page: 1,
  limit: 8,
  total: 0,
  totalPages: 1,
  counts: {
    customers: 0,
    managers: 0,
    admins: 0,
  },
}

const PAGE_SIZE = 8
const EDITABLE_ROLES: Array<"CUSTOMER" | "MANAGER"> = ["CUSTOMER", "MANAGER"]
const roles = [
  { value: "ALL", label: "All users", count: "all", icon: UsersRound },
  { value: "CUSTOMER", label: "Customers", count: "customers", icon: Users },
  { value: "MANAGER", label: "Store managers", count: "managers", icon: Store },
  { value: "ADMIN", label: "Admins", count: "admins", icon: ShieldCheck },
] as const

function formatRoleLabel(role: UserRole) {
  if (role === "MANAGER") return "Store Manager"
  if (role === "ADMIN") return "Admin"
  return "Customer"
}

function RoleSelect({
  user,
  updating,
  onChangeRole,
}: {
  user: AdminUser
  updating: boolean
  onChangeRole: (user: AdminUser, nextRole: "CUSTOMER" | "MANAGER") => void
}) {
  const isAdmin = user.role === "ADMIN"
  const isAssignedManager =
    user.role === "MANAGER" && Boolean(user.assignedStoreId)
  const isDisabled = updating || isAdmin || isAssignedManager

  const disabledReason = isAdmin
    ? "Admin accounts cannot be modified"
    : isAssignedManager
      ? "Unassign this manager from their store before changing role"
      : undefined

  return (
    <div title={disabledReason}>
      <Select
        modal={false}
        value={user.role}
        disabled={isDisabled}
        onValueChange={(value) => {
          if (value === "CUSTOMER" || value === "MANAGER") {
            onChangeRole(user, value)
          }
        }}
      >
        <SelectTrigger
          aria-description={disabledReason}
          aria-label={`Change role for ${user.name}`}
          className="h-9! w-full rounded-lg bg-muted/50 text-sm disabled:opacity-75 max-md:px-2 max-md:text-xs"
        >
          <SelectValue>{formatRoleLabel(user.role)}</SelectValue>
        </SelectTrigger>
        <SelectContent align="end" alignItemWithTrigger={false}>
          {EDITABLE_ROLES.map((role) => (
            <SelectItem key={role} value={role}>
              {formatRoleLabel(role)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function getRoleBadgeClass(role: UserRole) {
  if (role === "ADMIN") {
    return "border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
  }
  if (role === "MANAGER") {
    return "border border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
  }
  return "border border-border bg-muted text-muted-foreground"
}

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
  if (status === "DEACTIVATED") {
    return {
      label: "Deactivated",
      badgeClass: "bg-destructive/15 text-destructive",
      dotClass: "bg-destructive",
    }
  }
  return null
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function ManageUsersTable() {
  const { refresh: refreshApprovals } = useContext(PendingCountContext)
  const router = useRouter()
  const prefersReducedMotion = useReducedMotion()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [meta, setMeta] = useState<UserMeta>(DEFAULT_META)
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL")
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let ignore = false

    async function loadUsers() {
      setLoading(true)
      setError("")

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
          sort: sortOrder,
        })
        if (debouncedSearch) params.set("search", debouncedSearch)
        if (roleFilter !== "ALL") params.set("role", roleFilter)

        const res = await fetch(`/api/v1/admin/users?${params.toString()}`, {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        if (res.status === 403) {
          if (!ignore) {
            setError("You do not have permission to view platform users.")
          }
          return
        }

        if (!res.ok) {
          if (!ignore) {
            setError("Failed to load users. Please try again.")
          }
          return
        }

        const body = (await res.json()) as {
          success?: boolean
          data?: AdminUser[]
          meta?: UserMeta
        }

        if (!ignore) {
          if (body.meta && currentPage > body.meta.totalPages) {
            setCurrentPage(Math.max(1, body.meta.totalPages))
            return
          }
          setUsers(Array.isArray(body.data) ? body.data : [])
          if (body.meta) setMeta(body.meta)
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

    loadUsers()
    return () => {
      ignore = true
    }
  }, [reloadTick, debouncedSearch, roleFilter, sortOrder, currentPage, router])

  async function handleRoleChange(
    user: AdminUser,
    nextRole: "CUSTOMER" | "MANAGER"
  ) {
    if (
      updatingUserId ||
      loading ||
      nextRole === user.role ||
      user.role === "ADMIN" ||
      (user.role === "MANAGER" && user.assignedStoreId)
    )
      return

    setUpdatingUserId(user.id)
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: nextRole }),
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
        toast.error("Role update failed", {
          description: body.message || "Unable to update user role.",
        })
        return
      }

      toast.success("Role updated", {
        description: `${user.name} is now ${formatRoleLabel(nextRole)}.`,
      })
      setReloadTick((n) => n + 1)
      refreshApprovals()
    } catch {
      toast.error("Connection error", {
        description: "Unable to update user role right now.",
      })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const totalGlobalUsers =
    meta.counts.customers + meta.counts.managers + meta.counts.admins
  const totalPages = Math.max(1, meta.totalPages)
  const safePage = Math.min(meta.page, totalPages)
  const showingFrom = meta.total === 0 ? 0 : (safePage - 1) * meta.limit + 1
  const showingTo = (safePage - 1) * meta.limit + users.length

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  function handleRoleFilterChange(value: RoleFilter) {
    setRoleFilter(value)
    setCurrentPage(1)
  }

  function handleSortOrderChange(value: SortOrder) {
    setSortOrder(value)
    setCurrentPage(1)
  }

  function handleClearFilters() {
    setSearchQuery("")
    setDebouncedSearch("")
    setRoleFilter("ALL")
    setSortOrder("asc")
    setCurrentPage(1)
  }

  const showInitialSkeleton = loading && !hasLoaded

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Users
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review accounts, update roles and check manager status.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setReloadTick((n) => n + 1)}
          disabled={loading || updatingUserId !== null}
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
          <span className="sr-only">Loading users</span>
          <div aria-hidden="true" className="motion-safe:animate-pulse">
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-4">
                {roles.map(({ value }) => (
                  <div
                    key={value}
                    className="flex h-20 flex-col justify-center gap-2 rounded-xl border px-3 sm:h-24"
                  >
                    <div className="h-3 w-1/2 rounded bg-muted" />
                    <div className="size-8 rounded-lg bg-muted" />
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <div className="col-span-2 h-10 flex-1 rounded-lg bg-muted" />

                <div className="h-10 w-28 rounded-lg bg-muted sm:w-36" />
              </div>
            </div>
            <div className="h-10 border-y bg-muted/60" />
            {Array.from({ length: PAGE_SIZE }, (_, index) => (
              <div
                key={index}
                className="flex items-start gap-3 border-b px-4 py-3.5 sm:px-5 md:items-center"
              >
                <div className="size-9 shrink-0 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-4 w-2/3 max-w-36 rounded bg-muted" />
                  <div className="mt-2 h-3 w-4/5 max-w-52 rounded bg-muted xl:hidden" />
                  <div className="mt-3 flex items-center justify-between gap-2 md:hidden">
                    <div className="h-5 w-14 rounded bg-muted" />
                    <div className="h-9 w-36 rounded-lg bg-muted" />
                  </div>
                </div>
                <div className="hidden w-[32%] xl:block">
                  <div className="h-3 w-3/4 rounded bg-muted" />
                </div>
                <div className="hidden w-33 md:block">
                  <div className="h-6 w-20 rounded bg-muted" />
                </div>
                <div className="hidden w-33 md:block">
                  <div className="h-5 w-16 rounded-full bg-muted" />
                </div>
                <div className="hidden h-9 w-41 rounded-lg bg-muted md:block" />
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
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.25, delay: 0.12, ease: "easeOut" }
          }
          className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
        >
          <div className="space-y-4 p-4 sm:p-5">
            <div
              role="group"
              aria-label="Filter by role"
              className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-4"
            >
              {roles.map(({ value, label, count, icon: Icon }) => {
                const selected = roleFilter === value
                return (
                  <motion.button
                    type="button"
                    key={value}
                    aria-pressed={selected}
                    onClick={() =>
                      handleRoleFilterChange(selected ? "ALL" : value)
                    }
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.99 }
                    }
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className={`group flex min-h-20 items-center justify-center gap-1 rounded-xl border px-1 py-3 text-center transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:min-h-24 sm:gap-2 sm:px-2 xl:justify-start xl:gap-3 xl:px-4 xl:text-left ${selected ? "border-primary bg-[#E8F4E7] text-secondary dark:bg-primary/10 dark:text-primary" : "border-border bg-background hover:bg-primary/5"}`}
                  >
                    <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-secondary md:grid dark:text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                        {count === "all"
                          ? totalGlobalUsers
                          : meta.counts[count]}
                      </span>
                      <span className="text-xs font-medium sm:text-sm">
                        {label}
                      </span>
                    </span>
                  </motion.button>
                )
              })}
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative col-span-2 min-w-0 flex-1">
                <Search
                  aria-hidden="true"
                  className="absolute top-3 left-3 size-4 text-muted-foreground"
                />
                <input
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  aria-label="Search by name or email"
                  placeholder="Search users"
                  className="h-10 w-full rounded-lg border border-input bg-background px-9 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => handleSearchChange("")}
                    className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-lg hover:text-primary"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <div className="w-28 shrink-0 sm:w-36">
                <Select
                  value={sortOrder}
                  onValueChange={(value) => {
                    if (value === "asc" || value === "desc") {
                      handleSortOrderChange(value)
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Sort users by name"
                    className="h-10! w-full rounded-lg border-input bg-background px-2 text-xs font-medium sm:px-3 sm:text-sm"
                  >
                    <SelectValue>
                      {sortOrder === "asc" ? "Name A–Z" : "Name Z–A"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="end" alignItemWithTrigger={false}>
                    <SelectItem value="asc">Name A–Z</SelectItem>
                    <SelectItem value="desc">Name Z–A</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          {!users.length ? (
            <div role="status" className="border-t px-4 py-12 text-center">
              <p className="font-semibold">
                {totalGlobalUsers
                  ? "No matching users"
                  : "No registered users yet"}
              </p>
              {totalGlobalUsers > 0 && (
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="mt-3"
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <table
              aria-busy={loading}
              className="w-full table-fixed text-left text-sm"
            >
              <caption className="sr-only">
                User accounts and store manager status
              </caption>
              <thead className="border-y bg-muted/60 text-xs">
                <tr>
                  <th
                    scope="col"
                    aria-sort={sortOrder === "asc" ? "ascending" : "descending"}
                    className="px-4 py-3 font-semibold sm:px-5"
                  >
                    User
                  </th>
                  <th
                    scope="col"
                    className="hidden w-[32%] px-3 font-semibold xl:table-cell"
                  >
                    Email
                  </th>
                  <th
                    scope="col"
                    className="hidden w-36 px-3 font-semibold md:table-cell"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="hidden w-36 px-2 font-semibold md:table-cell"
                  >
                    Manager status
                  </th>
                  <th
                    scope="col"
                    className="hidden w-48 pr-5 pl-2 font-semibold md:table-cell"
                  >
                    Change role
                  </th>
                </tr>
              </thead>
              <tbody
                className={`divide-y motion-safe:transition-opacity ${loading ? "opacity-80" : ""}`}
              >
                {users.map((user) => {
                  const status =
                    user.role === "MANAGER"
                      ? getStatusBadge(user.managerStatus)
                      : null
                  const roleBadge = (
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${getRoleBadgeClass(user.role)}`}
                    >
                      {formatRoleLabel(user.role)}
                    </span>
                  )
                  const statusBadge = status && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.badgeClass}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${status.dotClass}`}
                      />
                      {status.label}
                    </span>
                  )
                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-muted/35"
                    >
                      <td className="px-4 py-3.5 sm:px-5">
                        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 md:flex md:gap-3">
                          <Avatar className="col-start-1 row-span-2 row-start-1 size-9">
                            <AvatarImage src={user.image || undefined} alt="" />
                            <AvatarFallback className="bg-primary/10 text-secondary dark:text-primary">
                              {getInitials(user.name) || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="contents min-w-0 wrap-anywhere md:block">
                            <p className="col-start-2 row-start-1 font-semibold">
                              {user.name}
                            </p>
                            <p className="col-span-2 col-start-2 row-start-2 text-[13px] text-muted-foreground xl:hidden">
                              {user.email}
                            </p>
                          </div>
                          <div className="col-start-3 row-start-1 md:hidden">
                            {roleBadge}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 md:hidden">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {statusBadge ?? <span>Change role</span>}
                          </div>
                          <div className="ml-auto w-36 min-[390px]:w-40">
                            <RoleSelect
                              user={user}
                              updating={loading || updatingUserId !== null}
                              onChangeRole={handleRoleChange}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-3 wrap-anywhere text-muted-foreground xl:table-cell">
                        {user.email}
                      </td>
                      <td className="hidden px-3 md:table-cell">{roleBadge}</td>
                      <td className="hidden px-2 md:table-cell">
                        {statusBadge ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="hidden pr-5 pl-2 md:table-cell">
                        <RoleSelect
                          user={user}
                          updating={loading || updatingUserId !== null}
                          onChangeRole={handleRoleChange}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <div className="flex flex-col items-center justify-between gap-3 border-t px-3 py-4 text-sm sm:flex-row sm:px-5">
            <p role="status" className="text-muted-foreground tabular-nums">
              Showing {showingFrom}–{showingTo} of {meta.total}{" "}
              {meta.total === 1 ? "user" : "users"}
            </p>
            <nav aria-label="User pages" className="flex items-center gap-2">
              <Button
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
          <p className="border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground sm:px-5">
            Admin roles are protected. Unassign a manager from their store
            before changing their role.
          </p>
        </motion.section>
      )}
    </div>
  )
}
