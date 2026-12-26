"use client"

import type { ReactNode } from "react"
import {
  CreditCard,
  LayoutDashboard,
  PackageCheck,
  ShoppingCart,
  Sparkles,
} from "lucide-react"

import {
  DashboardShell,
  type DashboardNavItem,
} from "@/features/dashboard/dashboard-shell"

const CUSTOMER_LINKS: DashboardNavItem[] = [
  { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard, enabled: true },
  { href: "/dashboard/customer/cart", label: "My Cart", icon: ShoppingCart, enabled: true },
  { href: "/dashboard/customer/checkout", label: "Checkout", icon: CreditCard, enabled: true },
  { href: "/dashboard/customer/orders", label: "My Orders", icon: PackageCheck, enabled: true },
  { href: "/dashboard/customer/assistant", label: "AI Assistant", icon: Sparkles, enabled: true },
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
