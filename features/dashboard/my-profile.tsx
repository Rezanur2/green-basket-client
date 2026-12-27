"use client"

import { normalizePhoneDigits } from "@/lib/phone"
import { useContext, useRef, useState, type FormEvent } from "react"
import { LoaderCircle, Save } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { authClient } from "@/lib/auth-client"
import { ProfileContext, type LiveUserProfile } from "./dashboard-shell"
import {
  editableFields,
  saveProfile,
  validateProfile,
  type ProfileErrors,
} from "./profile-api"

const fields = [
  {
    id: "name",
    label: "Full name",
    type: "text",
    autoComplete: "name",
    placeholder: "Your full name",
  },
  {
    id: "phone",
    label: "Phone",
    type: "tel",
    autoComplete: "tel",
    placeholder: "Phone number",
  },
  {
    id: "image",
    label: "Profile image URL",
    type: "url",
    autoComplete: "photo",
    placeholder: "https://example.com/photo.jpg",
  },
  {
    id: "address",
    label: "Address",
    type: "textarea",
    autoComplete: "street-address",
    placeholder: "Street, area and city",
  },
] as const

export function MyProfile() {
  const context = useContext(ProfileContext)
  return context && <ProfileForm key={context.profile.id} {...context} />
}

function ProfileForm({
  profile,
  onSaved,
}: {
  profile: LiveUserProfile
  onSaved: (profile: LiveUserProfile) => void
}) {
  const { refetch } = authClient.useSession()
  const [draft, setDraft] = useState(() => editableFields(profile))
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [saving, setSaving] = useState(false)
  const saveInFlight = useRef(false)
  const store = profile.assignedStore
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

  function resetForm(saved: LiveUserProfile) {
    setDraft(editableFields(saved))
    setErrors({})
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saveInFlight.current) return
    const changes = {
      name: draft.name.trim(),
      phone: normalizePhoneDigits(draft.phone.trim()),
      image: draft.image.trim(),
      address: draft.address.trim(),
    }
    const validation = validateProfile(changes)
    setErrors(validation)
    if (Object.keys(validation).length) return

    saveInFlight.current = true
    setSaving(true)
    try {
      const saved = await saveProfile(changes)
      onSaved(saved)
      resetForm(saved)
      toast.success("Profile updated")
      await refetch({ query: { disableCookieCache: true } }).catch(() => {
        toast.warning("Profile saved, but the account menu could not refresh.")
      })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save your profile."
      )
    } finally {
      saveInFlight.current = false
      setSaving(false)
    }
  }

  return (
    <div className="@container space-y-6">
      <header className="space-y-1 border-b pb-5">
        <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
          My Profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile photo and contact details.
        </p>
      </header>
      <section className="mx-auto w-full max-w-4xl overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="flex items-center gap-4 border-b bg-primary/5 p-5 @md:p-6">
          <Avatar className="size-16 @md:size-20">
            {profile.image && (
              <AvatarImage
                src={profile.image}
                referrerPolicy="no-referrer"
                alt=""
              />
            )}
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1 wrap-anywhere">
            <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary capitalize">
              {profile.role === "MANAGER"
                ? "Store Manager"
                : profile.role.toLowerCase()}
            </span>
            <h2 className="font-sans text-lg font-semibold">{profile.name}</h2>
            <p className="text-sm text-muted-foreground">{profile.email}</p>
          </div>
        </div>
        {profile.role === "MANAGER" && (
          <dl className="grid gap-4 border-b p-5 text-sm @md:grid-cols-2 @md:p-6">
            <div>
              <dt className="text-muted-foreground">Manager status</dt>
              <dd className="font-medium capitalize">
                {profile.managerStatus?.toLowerCase() ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Assigned store</dt>
              <dd className="font-medium wrap-anywhere">
                {store?.name ?? "Not assigned"}
                {store && !store.isActive && " (inactive)"}
              </dd>
            </div>
          </dl>
        )}
        <form noValidate onSubmit={handleSubmit}>
          <fieldset
            disabled={saving}
            className="grid min-w-0 gap-5 p-5 @md:grid-cols-2 @md:p-6"
          >
            {fields.map(({ id, label, type, autoComplete, placeholder }) => {
              const props = {
                id,
                autoComplete,
                placeholder,
                value: draft[id],
                "aria-invalid": !!errors[id],
                "aria-describedby": errors[id] ? id + "-error" : undefined,
                onChange: (
                  event: React.ChangeEvent<
                    HTMLInputElement | HTMLTextAreaElement
                  >
                ) => {
                  setDraft({ ...draft, [id]: event.target.value })
                  setErrors({ ...errors, [id]: undefined })
                },
              }
              return (
                <div
                  key={id}
                  className={
                    id === "image" || id === "address"
                      ? "col-span-full space-y-2"
                      : "space-y-2"
                  }
                >
                  <Label htmlFor={id}>
                    {label}
                    {id !== "name" && (
                      <span className="text-xs font-normal text-muted-foreground">
                        (optional)
                      </span>
                    )}
                  </Label>
                  {type === "textarea" ? (
                    <Textarea {...props} rows={3} />
                  ) : (
                    <Input
                      {...props}
                      type={type}
                      required={id === "name"}
                      className="h-10"
                    />
                  )}
                  {errors[id] && (
                    <p
                      id={id + "-error"}
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {errors[id]}
                    </p>
                  )}
                </div>
              )
            })}
          </fieldset>
          <div className="flex flex-wrap justify-end gap-3 border-t p-5 @md:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => resetForm(profile)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
