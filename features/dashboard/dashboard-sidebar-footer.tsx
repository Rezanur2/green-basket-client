"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { House, LogOut, UserCircle } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { signOutUser } from "@/components/shared/Userinfo"

interface SidebarFooterUser {
  name?: string | null
  email?: string | null
  image?: string | null
}

interface DashboardSidebarFooterProps {
  profileHref: string
  isProfile: boolean
  user: SidebarFooterUser
  collapsed?: boolean
  onNavigate?: () => void
}

export function DashboardSidebarFooter({
  profileHref,
  isProfile,
  user,
  collapsed = false,
  onNavigate,
}: DashboardSidebarFooterProps) {
  const router = useRouter()

  async function handleLogout() {
    onNavigate?.()
    await signOutUser(router)
  }

  const displayName = user.name?.trim() || user.email || "Account"
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

  return (
    <div className="mt-auto flex shrink-0 flex-col gap-1 border-t border-[#D1E5D2] pt-2 dark:border-[#1E3B29]">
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
        <UserCircle
          className={`size-4 shrink-0 ${isProfile ? "text-accent" : "text-[#3F634A] dark:text-[#9FC2AA]"}`}
          aria-hidden="true"
        />
        <span data-sidebar-label>My Profile</span>
      </Link>

      <Link
        href="/"
        title="Back to Home"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#16351F] transition-colors hover:bg-[#D6ECD8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring dark:text-[#E2F0E5] dark:hover:bg-[#1A3525]"
      >
        <House
          className="size-4 shrink-0 text-[#3F634A] dark:text-[#9FC2AA]"
          aria-hidden="true"
        />
        <span data-sidebar-label>Back to Home</span>
      </Link>

      {collapsed ? (
        <div className="flex justify-center pt-0.5">
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout"
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#16351F] transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring dark:text-[#E2F0E5] dark:hover:bg-destructive/20 dark:hover:text-red-300"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-1.5 flex items-center justify-between gap-2.5 border-t border-[#D1E5D2] pt-2 dark:border-[#1E3B29]">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar className="size-9 shrink-0">
              <AvatarImage
                src={user.image || undefined}
                alt={displayName}
                referrerPolicy="no-referrer"
              />
              <AvatarFallback>{initials || "U"}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#16351F] dark:text-[#E2F0E5]">
                {displayName}
              </p>
              {user.email && (
                <p className="truncate text-xs text-[#3F634A] dark:text-[#9FC2AA]">
                  {user.email}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout"
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#16351F] transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring dark:text-[#E2F0E5] dark:hover:bg-destructive/20 dark:hover:text-red-300"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
