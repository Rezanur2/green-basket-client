import type { ReactNode } from "react"
import { AdminShell } from "@/features/admin/admin-shell"

// Route protection (ADMIN guard) is pending S06/C06.
export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return <AdminShell>{children}</AdminShell>
}
