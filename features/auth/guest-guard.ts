import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { getDashboardHref } from "@/lib/dashboard-href"

const apiServer = process.env.API_SERVER_URL || "http://localhost:5000"

export async function redirectIfAuthenticated() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  if (!cookieHeader) {
    return
  }

  let dashboardHref: string | null = null

  try {
    const res = await fetch(`${apiServer}/api/v1/users/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) {
      return
    }

    const body = (await res.json().catch(() => null)) as {
      success?: boolean
      data?: { role?: string | null }
    } | null

    if (body?.success && body.data?.role) {
      dashboardHref = getDashboardHref(body.data.role)
    }
  } catch {
    return
  }

  if (dashboardHref) {
    redirect(dashboardHref)
  }
}
