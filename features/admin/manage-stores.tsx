"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Pencil,
  Power,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { StoreDialog } from "./store-dialog"

type StatusFilter = "all" | "true" | "false"

interface StoreEntry {
  id: string
  name: string
  slug: string
  logoUrl?: string
  description?: string
  address?: string
  phone?: string
  isActive: boolean
}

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

  const showInitialSkeleton = loading && !hasLoaded
  const totalPages = Math.max(1, meta.totalPages)
  const safePage = Math.min(meta.page, totalPages)
  const showingFrom = meta.total === 0 ? 0 : (safePage - 1) * meta.limit + 1
  const showingTo = (safePage - 1) * meta.limit + stores.length
  const hasActiveFilters = Boolean(debouncedSearch || statusFilter !== "all")

  const summaries = [
    {
      label: "Total stores",
      count: hasLoaded ? meta.counts.total : undefined,
      icon: Store,
      tone: "bg-primary/10 text-secondary dark:text-primary",
    },
    {
      label: "Active",
      count: hasLoaded ? meta.counts.active : undefined,
      icon: CircleCheck,
      tone: "bg-[#E8F4E7] text-[#0C5935] dark:bg-primary/15 dark:text-primary",
    },
    {
      label: "Inactive",
      count: hasLoaded ? meta.counts.inactive : undefined,
      icon: CirclePause,
      tone: "bg-muted text-muted-foreground",
    },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Manage Stores
        </h1>
        <StoreDialog onCreated={handleStoreCreated} />
      </header>

      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {summaries.map(({ label, count, icon: Icon, tone }, index) => (
          <motion.div
            key={label}
            initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.2,
              delay: reduceMotion ? 0 : index * 0.04,
            }}
            className="relative rounded-xl border border-border bg-card px-1.5 py-4 text-center shadow-xs sm:px-5 sm:text-left"
          >
            <dt className="flex flex-col items-center gap-2 text-xs font-medium text-foreground sm:items-start sm:text-sm">
              <span
                className={`grid size-8 place-items-center rounded-lg sm:absolute sm:top-1/2 sm:right-4 sm:size-10 sm:-translate-y-1/2 ${tone}`}
              >
                <Icon className="size-4 sm:size-5" aria-hidden="true" />
              </span>
              {label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">
              {count ?? (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">Unavailable</span>
                </>
              )}
            </dd>
          </motion.div>
        ))}
      </dl>

      <section
        aria-labelledby="store-directory"
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <h2
            id="store-directory"
            className="text-lg font-semibold tracking-tight"
          >
            Store directory
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <div className="relative col-span-2 min-w-0 sm:flex-1 xl:w-72">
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
                className="h-10 pr-9 pl-9 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => handleSearchChange("")}
                  className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                if (value === "all" || value === "true" || value === "false") {
                  handleStatusChange(value)
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="h-10! w-full text-xs sm:w-36 sm:text-sm"
              >
                <SelectValue>
                  {statusFilter === "all"
                    ? "All statuses"
                    : statusFilter === "true"
                      ? "Active"
                      : "Inactive"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end" alignItemWithTrigger={false}>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => setReloadTick((n) => n + 1)}
              className="h-10 gap-2"
            >
              <RefreshCw
                aria-hidden="true"
                className={loading ? "animate-spin" : undefined}
              />
              Refresh
            </Button>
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
            className={`divide-y transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            {stores.map((store) => (
              <li
                key={store.id}
                className="grid gap-3 p-4 text-sm wrap-anywhere sm:p-5 xl:grid-cols-[1.3fr_1.2fr_1fr_6rem_11rem] xl:items-center"
              >
                <div className="flex items-center gap-3 font-semibold">
                  <Avatar className="size-10 rounded-lg">
                    <AvatarImage
                      src={store.logoUrl || undefined}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                    <AvatarFallback>
                      <Store aria-hidden="true" className="size-5" />
                    </AvatarFallback>
                  </Avatar>
                  {store.name}
                </div>
                <span>{store.address || "—"}</span>
                <span>{store.phone || "—"}</span>
                <span
                  className={
                    store.isActive
                      ? "font-medium text-secondary dark:text-primary"
                      : "text-muted-foreground"
                  }
                >
                  {store.isActive ? "Active" : "Inactive"}
                </span>
                <div className="flex gap-2 xl:justify-end">
                  <Button disabled variant="outline" title="Coming soon">
                    <Pencil />
                    Edit
                  </Button>
                  <Button disabled variant="outline" title="Coming soon">
                    <Power />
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm sm:px-5">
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
        )}
      </section>
    </div>
  )
}
