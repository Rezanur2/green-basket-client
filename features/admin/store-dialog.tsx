"use client"

import { normalizePhoneDigits } from "@/lib/phone"
import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { ImageIcon, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

function isLogoUrl(url: string) {
  return /^https?:\/\//i.test(url) && URL.canParse(url)
}

export interface StoreDialogValues {
  id: string
  name: string
  logoUrl?: string
  description?: string
  address?: string
  phone?: string
}

function StoreForm({
  store,
  onSuccess,
}: {
  store?: StoreDialogValues
  onSuccess: () => void
}) {
  const router = useRouter()
  const isEditing = Boolean(store)
  const [preview, setPreview] = useState(
    store?.logoUrl && isLogoUrl(store.logoUrl) ? store.logoUrl : ""
  )
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<{
    name?: string
    logoUrl?: string
    description?: string
    address?: string
    phone?: string
  }>({})

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const form = event.currentTarget
    const data = new FormData(form)
    const details = {
      name: String(data.get("name") ?? "").trim(),
      logoUrl: String(data.get("logoUrl") ?? "").trim(),
      description: String(data.get("description") ?? "").trim(),
      address: String(data.get("address") ?? "").trim(),
      phone: normalizePhoneDigits(String(data.get("phone") ?? "").trim()),
    }

    const issues: typeof errors = {}
    if (!details.name) {
      issues.name = "Enter a store name."
    } else if (details.name.length < 2 || details.name.length > 100) {
      issues.name = "Store name must be between 2 and 100 characters."
    }
    if (details.logoUrl && !isLogoUrl(details.logoUrl)) {
      issues.logoUrl = "Enter an image URL starting with https:// or http://."
    }
    if (details.description.length > 500) {
      issues.description = "Description must be 500 characters or fewer."
    }
    if (details.address.length > 250) {
      issues.address = "Address must be 250 characters or fewer."
    }
    const digits = details.phone.replace(/\D/g, "")
    if (
      details.phone &&
      (!/^[+\d\s()-]{6,25}$/.test(details.phone) || digits.length < 6)
    ) {
      issues.phone = "Enter a valid phone number with at least 6 digits."
    }

    setErrors(issues)
    const firstError = Object.keys(issues)[0]
    if (firstError) {
      form.querySelector<HTMLElement>("[name=" + firstError + "]")?.focus()
      return
    }

    setSubmitting(true)
    try {
      const endpoint = store
        ? `/api/v1/admin/stores/${store.id}`
        : "/api/v1/admin/stores"
      const res = await fetch(endpoint, {
        method: store ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(details),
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
          isEditing ? "Could not update store" : "Could not create store",
          {
            description:
              body.message || "Please check the store details and try again.",
          }
        )
        return
      }

      toast.success(isEditing ? "Store updated" : "Store created", {
        description: `${body.data?.name || details.name} has been ${
          isEditing ? "updated" : "added"
        }.`,
      })
      form.reset()
      setPreview("")
      setErrors({})
      onSuccess()
    } catch {
      toast.error("Connection error", {
        description: isEditing
          ? "Unable to update the store right now."
          : "Unable to create the store right now.",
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
        if (Object.keys(errors).length > 0) setErrors({})
      }}
      className="grid min-w-0 gap-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="store-name">
          Store Name{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          id="store-name"
          name="name"
          required
          defaultValue={store?.name ?? ""}
          autoComplete="organization"
          className="h-10"
          aria-invalid={!!errors.name}
          aria-describedby="name-error"
        />
        {errors.name && (
          <p id="name-error" role="alert" className="text-xs text-destructive">
            {errors.name}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="store-logo">
          Store Logo URL{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <div className="flex items-center gap-3">
          <Avatar className="size-11 rounded-lg ring-1 ring-border">
            {preview && (
              <AvatarImage
                key={preview}
                src={preview}
                alt="Store logo preview"
                referrerPolicy="no-referrer"
                className="object-contain"
              />
            )}
            <AvatarFallback className="rounded-lg">
              <ImageIcon aria-hidden="true" className="size-5" />
            </AvatarFallback>
          </Avatar>
          <Input
            type="url"
            id="store-logo"
            name="logoUrl"
            defaultValue={store?.logoUrl ?? ""}
            placeholder="https://…"
            className="h-10"
            aria-invalid={!!errors.logoUrl}
            aria-describedby="logo-error"
            onChange={() => setPreview("")}
            onBlur={(event) => {
              const url = event.target.value.trim()
              setPreview(isLogoUrl(url) ? url : "")
            }}
          />
        </div>
        {errors.logoUrl && (
          <p id="logo-error" role="alert" className="text-xs text-destructive">
            {errors.logoUrl}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="store-description">Description</Label>
        <Textarea
          id="store-description"
          name="description"
          rows={3}
          defaultValue={store?.description ?? ""}
          className="max-h-32 resize-y"
          aria-invalid={!!errors.description}
          aria-describedby="description-error"
        />
        {errors.description && (
          <p
            id="description-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.description}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="store-address">Address</Label>
        <Input
          id="store-address"
          name="address"
          defaultValue={store?.address ?? ""}
          autoComplete="street-address"
          className="h-10"
          aria-invalid={!!errors.address}
          aria-describedby="address-error"
        />
        {errors.address && (
          <p
            id="address-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.address}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="store-phone">Phone Number</Label>
        <Input
          id="store-phone"
          name="phone"
          defaultValue={store?.phone ?? ""}
          autoComplete="tel"
          type="tel"
          className="h-10"
          aria-invalid={!!errors.phone}
          aria-describedby="phone-error"
        />
        {errors.phone && (
          <p id="phone-error" role="alert" className="text-xs text-destructive">
            {errors.phone}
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
              : "Save store"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function StoreDialog({
  store,
  onCreated,
  onUpdated,
}: {
  store?: StoreDialogValues
  onCreated?: () => void
  onUpdated?: () => void
}) {
  const [open, setOpen] = useState(false)
  const isEditing = Boolean(store)

  function handleSuccess() {
    setOpen(false)
    if (isEditing) {
      onUpdated?.()
    } else {
      onCreated?.()
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {isEditing ? (
        <DialogTrigger render={<Button type="button" variant="outline" />}>
          <Pencil aria-hidden="true" />
          Edit
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button className="h-10 gap-2 px-4" />}>
          <Plus aria-hidden="true" />
          Add Store
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90dvh] overflow-y-auto overscroll-contain motion-reduce:animate-none sm:max-w-lg">
        <DialogHeader className="pr-7">
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {isEditing ? "Edit Store" : "Add Store"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the store details below. The store slug stays unchanged."
              : "Enter the store details below. Only the store name is required."}
          </DialogDescription>
        </DialogHeader>
        <StoreForm
          key={open ? (store?.id ?? "new") : "closed"}
          store={store}
          onSuccess={handleSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
