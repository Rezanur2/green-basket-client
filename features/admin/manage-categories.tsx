"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  FolderTree,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { CategoryDialog } from "./category-dialog"

interface CategoryEntry {
  id: string
  name: string
  isActive: boolean
}

interface ConfirmAction {
  type: "status" | "delete"
  category: CategoryEntry
}

export function ManageCategories() {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const [categories, setCategories] = useState<CategoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null
  )
  const [processing, setProcessing] = useState(false)

  function refreshCategories() {
    setReloadTick((prev) => prev + 1)
  }

  useEffect(() => {
    let ignore = false

    async function loadCategories() {
      setLoading(true)
      setError("")

      try {
        const res = await fetch("/api/v1/admin/categories", {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        if (res.status === 403) {
          if (!ignore) {
            setError("You do not have permission to view categories.")
          }
          return
        }

        if (!res.ok) {
          if (!ignore) {
            setError("Failed to load categories. Please try again.")
          }
          return
        }

        const body = (await res.json()) as {
          success?: boolean
          data?: CategoryEntry[]
        }

        if (!ignore) {
          setCategories(Array.isArray(body.data) ? body.data : [])
          setHasLoaded(true)
        }
      } catch {
        if (!ignore) {
          setError("Unable to reach the server. Please try again.")
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    void loadCategories()
    return () => {
      ignore = true
    }
  }, [reloadTick, router])

  async function handleConfirmAction() {
    if (!confirmAction || processing) return

    const { type, category } = confirmAction
    const isDelete = type === "delete"
    const nextActive = !category.isActive

    setProcessing(true)
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: isDelete ? "DELETE" : "PATCH",
        headers: isDelete ? undefined : { "Content-Type": "application/json" },
        credentials: "include",
        body: isDelete ? undefined : JSON.stringify({ isActive: nextActive }),
      })

      if (res.status === 401) {
        router.replace("/login")
        return
      }

      const body = (await res.json()) as { message?: string }

      if (!res.ok) {
        toast.error(
          isDelete
            ? "Could not delete category"
            : "Could not update category status",
          {
            description: body.message || "Please try again.",
          }
        )
        return
      }

      if (isDelete) {
        toast.success("Category deleted", {
          description: `${category.name} has been removed.`,
        })
      } else {
        toast.success(
          nextActive ? "Category activated" : "Category deactivated",
          {
            description: nextActive
              ? `${category.name} is now visible to managers and customers.`
              : `${category.name} is now hidden from public and manager category lists.`,
          }
        )
      }

      setConfirmAction(null)
      refreshCategories()
    } catch {
      toast.error("Connection error", {
        description: isDelete
          ? "Unable to delete category right now."
          : "Unable to update category status right now.",
      })
    } finally {
      setProcessing(false)
    }
  }

  const showInitialSkeleton = loading && !hasLoaded
  const actionsDisabled = loading || processing

  function getConfirmDialogDetails() {
    if (!confirmAction) {
      return {
        title: "",
        description: "",
        buttonText: "",
        destructive: false,
      }
    }

    const { type, category } = confirmAction
    if (type === "delete") {
      return {
        title: `Delete ${category.name}?`,
        description:
          "This permanently removes the category. Categories referenced by existing products cannot be deleted.",
        buttonText: processing ? "Deleting..." : "Delete category",
        destructive: true,
      }
    }

    if (category.isActive) {
      return {
        title: `Deactivate ${category.name}?`,
        description:
          "Deactivating this category hides it from public category lists and prevents managers from selecting it for new products.",
        buttonText: processing ? "Updating..." : "Deactivate category",
        destructive: true,
      }
    }

    return {
      title: `Activate ${category.name}?`,
      description:
        "Activating this category makes it selectable for store products and visible in public category lists.",
      buttonText: processing ? "Updating..." : "Activate category",
      destructive: false,
    }
  }

  const confirmDialog = getConfirmDialogDetails()

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, rename, activate, or remove unused product categories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={actionsDisabled}
            onClick={refreshCategories}
            className="h-10 gap-2"
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "animate-spin" : undefined}
            />
            Refresh
          </Button>
          <CategoryDialog
            disabled={actionsDisabled}
            onSuccess={refreshCategories}
          />
        </div>
      </header>

      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        aria-labelledby="category-directory"
        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
          <h2
            id="category-directory"
            className="text-lg font-semibold tracking-tight"
          >
            Category directory
          </h2>
        </div>

        <div className="hidden grid-cols-[1.5fr_8rem_18rem] gap-3 border-b bg-muted/60 px-5 py-3 text-xs font-semibold md:grid">
          <span>Category</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>

        {showInitialSkeleton ? (
          <div role="status" className="divide-y">
            <span className="sr-only">Loading categories</span>
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3 px-5 py-4">
                <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
                <div className="h-6 w-16 animate-pulse rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="px-5 py-12 text-center">
            <AlertCircle
              className="mx-auto size-8 text-destructive"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={refreshCategories}
              className="mt-4 h-9 gap-2"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : categories.length ? (
          <ul
            className={`divide-y transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            {categories.map((category) => (
              <li
                key={category.id}
                className="grid gap-3 p-4 text-sm sm:p-5 md:grid-cols-[1.5fr_8rem_18rem] md:items-center"
              >
                <div className="flex items-center gap-3 font-semibold">
                  <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E8F4E7] text-[#0C5935] dark:bg-muted dark:text-accent">
                    <FolderTree className="size-4" aria-hidden="true" />
                  </div>
                  <span className="wrap-anywhere">{category.name}</span>
                </div>

                <span
                  className={
                    category.isActive
                      ? "font-medium text-secondary dark:text-primary"
                      : "text-muted-foreground"
                  }
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>

                <div className="flex flex-wrap gap-2 md:justify-end">
                  <CategoryDialog
                    category={category}
                    disabled={actionsDisabled}
                    onSuccess={refreshCategories}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionsDisabled}
                    onClick={() =>
                      setConfirmAction({ type: "status", category })
                    }
                  >
                    <Power aria-hidden="true" />
                    {category.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={actionsDisabled}
                    onClick={() =>
                      setConfirmAction({ type: "delete", category })
                    }
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center px-5 py-12 text-center sm:py-16">
            <div className="mb-5 grid size-16 -rotate-6 place-items-center rounded-2xl border border-primary/15 bg-primary/10 text-secondary dark:text-primary">
              <FolderTree
                className="size-8 rotate-6"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </div>
            <h3 className="text-lg font-semibold tracking-tight">
              No categories yet
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Click Add Category above to create your first product category.
            </p>
          </div>
        )}
      </motion.section>

      <AlertDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open && !processing) setConfirmAction(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={confirmDialog.destructive ? "destructive" : "default"}
              disabled={processing}
              onClick={handleConfirmAction}
            >
              {confirmDialog.buttonText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
