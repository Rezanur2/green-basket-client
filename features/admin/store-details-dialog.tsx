"use client"

import { Store } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export interface AssignedManagerSummary {
  id: string
  name: string
  email: string
  managerStatus: "PENDING" | "ACTIVE" | "DEACTIVATED" | null
}

export interface StoreDetailsEntry {
  id: string
  name: string
  slug: string
  logoUrl?: string
  description?: string
  address?: string
  phone?: string
  isActive: boolean
  assignedManagers?: AssignedManagerSummary[]
  createdAt?: string
  updatedAt?: string
}

function managerStatusBadge(status: AssignedManagerSummary["managerStatus"]) {
  if (status === "ACTIVE") {
    return {
      label: "Active",
      className: "bg-primary/10 text-secondary dark:text-primary",
    }
  }
  if (status === "DEACTIVATED") {
    return {
      label: "Deactivated",
      className: "bg-destructive/10 text-destructive",
    }
  }
  return {
    label: "Pending",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  }
}

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeStyle: "short",
})

function formatTimestamp(value?: string) {
  if (!value) return "—"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "—"
  return dateFormatter.format(parsed)
}

export function StoreDetailsDialog({
  store,
  onOpenChange,
}: {
  store: StoreDetailsEntry | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(store)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto overscroll-contain motion-reduce:animate-none sm:max-w-lg">
        <DialogHeader className="pr-7">
          <DialogTitle className="text-xl font-semibold tracking-tight">
            Store Details
          </DialogTitle>
          <DialogDescription>
            Read-only overview of the store profile and current status.
          </DialogDescription>
        </DialogHeader>

        {store && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-primary/5 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="size-12 shrink-0 rounded-lg ring-1 ring-border">
                  <AvatarImage
                    src={store.logoUrl || undefined}
                    alt={`${store.name} logo`}
                    referrerPolicy="no-referrer"
                    className="object-contain"
                  />
                  <AvatarFallback className="rounded-lg">
                    <Store aria-hidden="true" className="size-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-semibold wrap-anywhere text-foreground">
                    {store.name}
                  </p>
                  <p className="text-xs wrap-anywhere text-muted-foreground">
                    Slug: {store.slug}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                  store.isActive
                    ? "bg-primary/10 text-secondary dark:text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {store.isActive ? "Active" : "Inactive"}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">
                  Description
                </dt>
                <dd className="mt-1 leading-relaxed wrap-anywhere text-foreground">
                  {store.description || "No description provided."}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Address
                </dt>
                <dd className="mt-1 wrap-anywhere text-foreground">
                  {store.address || "—"}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Phone Number
                </dt>
                <dd className="mt-1 wrap-anywhere text-foreground">
                  {store.phone || "—"}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Created
                </dt>
                <dd className="mt-1 text-foreground">
                  {formatTimestamp(store.createdAt)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Last Updated
                </dt>
                <dd className="mt-1 text-foreground">
                  {formatTimestamp(store.updatedAt)}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 rounded-xl border border-border bg-card p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium text-muted-foreground">
                  Assigned Managers
                </h3>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {store.assignedManagers?.length ?? 0}
                </span>
              </div>

              {store.assignedManagers && store.assignedManagers.length > 0 ? (
                <ul className="divide-y divide-border">
                  {store.assignedManagers.map((manager) => {
                    const badge = managerStatusBadge(manager.managerStatus)
                    return (
                      <li
                        key={manager.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium wrap-anywhere text-foreground">
                            {manager.name}
                          </p>
                          <p className="text-xs wrap-anywhere text-muted-foreground">
                            {manager.email}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No managers assigned
                </p>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <DialogClose
            render={<Button type="button" variant="outline" className="h-10" />}
          >
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
