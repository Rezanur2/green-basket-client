"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, LogOut, UserCircle } from "lucide-react"

import { signOutUser } from "@/components/shared/Userinfo"

interface DashboardSidebarFooterProps {
  profileHref: string
  isProfile: boolean
  onNavigate?: () => void
}

export function DashboardSidebarFooter({
  profileHref,
  isProfile,
  onNavigate,
}: DashboardSidebarFooterProps) {
  const router = useRouter()

  async function handleLogout() {
    onNavigate?.()
    await signOutUser(router)
  }

  return (
    <div className="mt-auto flex shrink-0 flex-col gap-1 border-t border-[#D1E5D2] pt-3 dark:border-[#1E3B29]">
      <Link
        href={profileHref}
        title="My Profile"
        aria-current={isProfile ? "page" : undefined}
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
          isProfile
            ? "bg-secondary font-semibold text-white shadow-xs"
            : "font-medium text-[#16351F] hover:bg-[#D6ECD8] dark:text-[#E2F0E5] dark:hover:bg-[#1A3525]"
        }`}
      >
        <UserCircle className={`size-4 shrink-0 ${isProfile ? "text-accent" : "text-[#3F634A] dark:text-[#9FC2AA]"}`} aria-hidden="true" />
        <span data-sidebar-label>My Profile</span>
      </Link>

      <Link
        href="/" title="Back to Store"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring px-3 py-2.5 text-sm font-medium text-[#16351F] transition-colors hover:bg-[#D6ECD8] dark:text-[#E2F0E5] dark:hover:bg-[#1A3525]"
      >
        <ArrowLeft
          className="size-4 shrink-0 text-[#3F634A] dark:text-[#9FC2AA]"
          aria-hidden="true"
        />
        <span data-sidebar-label>Back to Store</span>
      </Link>

      <button
        type="button"
        title="Logout" onClick={handleLogout}
        className="flex w-full cursor-pointer items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring px-3 py-2.5 text-left text-sm font-medium text-[#16351F] transition-colors hover:bg-destructive/10 hover:text-destructive dark:text-[#E2F0E5] dark:hover:bg-destructive/20 dark:hover:text-red-300"
      >
        <LogOut className="size-4 shrink-0" aria-hidden="true" />
        <span data-sidebar-label>Logout</span>
      </button>
    </div>
  )
}
