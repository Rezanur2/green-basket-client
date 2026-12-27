export function getDashboardHref(role?: string | null) {
  const normalized = role?.toLowerCase()
  if (normalized === "admin" || normalized === "manager") {
    return `/dashboard/${normalized}`
  }
  return "/dashboard/customer"
}
