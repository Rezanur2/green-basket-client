"use client"

import type { ReactNode } from "react"
import {
  ClipboardList,
  LayoutDashboard,
  PlusSquare,
  Store,
} from "lucide-react"

import {
  DashboardShell,
  type DashboardNavItem,
} from "@/features/dashboard/dashboard-shell"

const MANAGER_LINKS: DashboardNavItem[] = [
  { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard, enabled: true },
  { href: "/dashboard/manager/store", label: "My Store", icon: Store, enabled: false },
  { href: "/dashboard/manager/add-product", label: "Add Products", icon: PlusSquare, enabled: false },
  { href: "/dashboard/manager/orders", label: "Manage Orders", icon: ClipboardList, enabled: false },
]

export default function ManagerDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardShell
      badgeLabel="Store Manager"
      homeHref="/dashboard/manager"
      allowedRole="MANAGER"
      navLinks={MANAGER_LINKS}
    >
      {children}
    </DashboardShell>
  )
}
