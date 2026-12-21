"use client"

import type { ReactNode } from "react"
import {
  BadgeCheck,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Store,
  Users,
} from "lucide-react"
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/features/dashboard/dashboard-shell"

const ADMIN_NAV_LINKS: DashboardNavItem[] = [
  {
    href: "/dashboard/admin",
    label: "Overview",
    icon: LayoutDashboard,
    enabled: true,
  },
  {
    href: "/dashboard/admin/users",
    label: "Manage Users",
    icon: Users,
    enabled: true,
  },
  {
    href: "/dashboard/admin/managers",
    label: "Store Managers",
    icon: BadgeCheck,
    enabled: false,
  },
  {
    href: "/dashboard/admin/stores",
    label: "Stores",
    icon: Store,
    enabled: false,
  },
  {
    href: "/dashboard/admin/categories",
    label: "Categories",
    icon: FolderTree,
    enabled: false,
  },
  {
    href: "/dashboard/admin/transactions",
    label: "Transactions",
    icon: CreditCard,
    enabled: false,
  },
]

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell
      badgeLabel="Admin"
      homeHref="/dashboard/admin"
      allowedRole="ADMIN"
      navLinks={ADMIN_NAV_LINKS}
    >
      {children}
    </DashboardShell>
  )
}
