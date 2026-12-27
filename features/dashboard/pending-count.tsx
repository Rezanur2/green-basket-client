"use client"

import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname } from "next/navigation"
import { fetchManagerOrders } from "@/features/orders/order-api"
import type { LiveUserProfile } from "./dashboard-shell"

export const PendingCountContext = createContext<{
  count: number | null
  refresh: () => void
  invalidate: () => void
  beginReport: () => (count: number | null) => void
}>({
  count: null,
  refresh: () => {},
  invalidate: () => {},
  beginReport: () => () => {},
})

export function PendingCountProvider({
  profile,
  children,
}: {
  profile: LiveUserProfile
  children: ReactNode
}) {
  const pathname = usePathname()
  const [count, setCount] = useState<number | null>(null)
  const request = useRef<AbortController | null>(null)
  const generation = useRef(0)
  const isAdmin = profile.role === "ADMIN"
  const storeId =
    profile.role === "MANAGER" &&
    profile.managerStatus === "ACTIVE" &&
    profile.assignedStoreId === profile.assignedStore?.id
      ? profile.assignedStoreId
      : null

  const invalidate = useCallback(() => {
    generation.current += 1
    request.current?.abort()
    request.current = null
  }, [])

  // Page requests and badge requests share one sequence, ordered by start time.
  const beginReport = useCallback(() => {
    invalidate()
    const current = generation.current
    return (value: number | null) => {
      if (current !== generation.current) return
      request.current = null
      setCount(value !== null && Number.isSafeInteger(value) && value > 0 ? value : null)
    }
  }, [invalidate])

  const refresh = useCallback(async () => {
    if (!isAdmin && !storeId) return
    const report = beginReport()
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    try {
      if (isAdmin) {
        const response = await fetch(
          "/api/v1/admin/managers?managerStatus=PENDING&page=1&limit=1",
          { credentials: "include", cache: "no-store", signal }
        )
        if (!response.ok) throw new Error()
        const body = await response.json()
        if (!signal.aborted) {
          report(body?.success === true ? body.meta?.counts?.pending : null)
        }
      } else {
        const { orders, meta } = await fetchManagerOrders({
          status: "PENDING",
          page: 1,
          limit: 1,
          signal,
        })
        if (!signal.aborted) {
          report(orders[0]?.storeId === storeId ? meta.total : null)
        }
      }
    } catch {
      if (!signal.aborted) report(null)
    }
  }, [isAdmin, storeId, beginReport])

  useEffect(() => {
    if (!isAdmin && !storeId) return
    const pageProvidesCount =
      (isAdmin && pathname === "/dashboard/admin/managers") ||
      (profile.assignedStore?.isActive && pathname === "/dashboard/manager")

    function onFocus() {
      if (!request.current) void refresh()
    }

    const initialLoad = pageProvidesCount ? undefined : window.setTimeout(onFocus, 0)
    window.addEventListener("focus", onFocus)
    return () => {
      window.clearTimeout(initialLoad)
      window.removeEventListener("focus", onFocus)
      invalidate()
    }
  }, [isAdmin, storeId, pathname, profile.assignedStore?.isActive, refresh, invalidate])

  return (
    <PendingCountContext.Provider value={{ count, beginReport, refresh, invalidate }}>
      {children}
    </PendingCountContext.Provider>
  )
}
