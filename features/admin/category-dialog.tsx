"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Pencil, Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface CategoryDialogValues {
  id: string
  name: string
}

function CategoryForm({
  category,
  onSuccess,
}: {
  category?: CategoryDialogValues
  onSuccess: () => void
}) {
  const router = useRouter()
  const nameInputRef = useRef<HTMLInputElement>(null)
  const isEditing = Boolean(category)
  const [submitting, setSubmitting] = useState(false)
  const [nameError, setNameError] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get("name") ?? "").trim()

    if (!name) {
      setNameError("Enter a category name.")
      nameInputRef.current?.focus()
      return
    }

    if (name.length < 2 || name.length > 80) {
      setNameError("Category name must be between 2 and 80 characters.")
      nameInputRef.current?.focus()
      return
    }

    setNameError("")
    setSubmitting(true)

    try {
      const endpoint = category
        ? `/api/v1/admin/categories/${category.id}`
        : "/api/v1/admin/categories"

      const res = await fetch(endpoint, {
        method: category ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name }),
      })

      if (res.status === 401) {
        router.replace("/login")
        return
      }

      const body = (await res.json()) as {
        success?: boolean
        message?: string
        data?: { name?: string }
      }

      if (!res.ok) {
        toast.error(
          isEditing ? "Could not update category" : "Could not create category",
          {
            description:
              body.message || "Please check the category name and try again.",
          }
        )
        return
      }

      toast.success(isEditing ? "Category updated" : "Category created", {
        description: `${body.data?.name || name} has been ${
          isEditing ? "updated" : "added"
        }.`,
      })
      onSuccess()
    } catch {
      toast.error("Connection error", {
        description: isEditing
          ? "Unable to update the category right now."
          : "Unable to create the category right now.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onChange={() => {
        if (nameError) setNameError("")
      }}
      className="grid gap-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="category-name">
          Category Name{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          ref={nameInputRef}
          id="category-name"
          name="name"
          required
          defaultValue={category?.name ?? ""}
          placeholder="e.g. Fresh Vegetables"
          className="h-10"
          aria-invalid={!!nameError}
          aria-describedby="category-name-error"
        />
        {nameError && (
          <p
            id="category-name-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {nameError}
          </p>
        )}
      </div>

      <DialogFooter className="gap-2">
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              disabled={submitting}
            />
          }
        >
          Cancel
        </DialogClose>
        <Button type="submit" className="h-10" disabled={submitting}>
          {submitting
            ? "Saving..."
            : isEditing
              ? "Save changes"
              : "Save category"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CategoryDialog({
  category,
  disabled,
  onSuccess,
}: {
  category?: CategoryDialogValues
  disabled?: boolean
  onSuccess?: () => void
}) {
  const [open, setOpen] = useState(false)
  const isEditing = Boolean(category)

  function handleSuccess() {
    setOpen(false)
    onSuccess?.()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {isEditing ? (
        <DialogTrigger
          render={<Button type="button" variant="outline" disabled={disabled} />}
        >
          <Pencil aria-hidden="true" />
          Edit
        </DialogTrigger>
      ) : (
        <DialogTrigger
          render={<Button className="h-10 gap-2 px-4" disabled={disabled} />}
        >
          <Plus aria-hidden="true" />
          Add Category
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-7">
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {isEditing ? "Edit Category" : "Add Category"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the category name below."
              : "Enter a unique name for the grocery category."}
          </DialogDescription>
        </DialogHeader>
        <CategoryForm
          key={open ? (category?.id ?? "new") : "closed"}
          category={category}
          onSuccess={handleSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
