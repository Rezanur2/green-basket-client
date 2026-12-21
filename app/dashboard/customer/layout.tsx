"use client"

import type { ReactNode } from "react"
import {
  CreditCard,
  LayoutDashboard,
  PackageCheck,
  ShoppingCart,
} from "lucide-react"

import {
  DashboardShell,
  type DashboardNavItem,
} from "@/features/dashboard/dashboard-shell"

const CUSTOMER_LINKS: DashboardNavItem[] = [
  { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard, enabled: true },
  { href: "/dashboard/customer/cart", label: "My Cart", icon: ShoppingCart, enabled: false },
  { href: "/dashboard/customer/checkout", label: "Checkout", icon: CreditCard, enabled: false },
  { href: "/dashboard/customer/orders", label: "My Orders", icon: PackageCheck, enabled: false },
]

export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <DashboardShell
      badgeLabel="Customer"
      homeHref="/dashboard/customer"
      allowedRole="CUSTOMER"
      navLinks={CUSTOMER_LINKS}
    >
      {children}
    </DashboardShell>
  )
}
