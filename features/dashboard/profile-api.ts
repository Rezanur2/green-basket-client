import type { LiveUserProfile } from "./dashboard-shell"

export function editableFields(profile: LiveUserProfile) {
  return {
    name: profile.name,
    phone: profile.phone ?? "",
    image: profile.image ?? "",
    address: profile.address ?? "",
  }
}

type ProfileFields = ReturnType<typeof editableFields>
export type ProfileErrors = Partial<Record<keyof ProfileFields, string>>

export function validateProfile(fields: ProfileFields) {
  const errors: ProfileErrors = {}
  if (!fields.name || fields.name.length > 100) {
    errors.name = "Enter a name between 1 and 100 characters."
  }
  if (fields.image.length > 500) {
    errors.image = "Use 500 characters or fewer."
  } else if (fields.image && !URL.canParse(fields.image)) {
    errors.image = "Enter a valid image URL."
  } else if (
    fields.image &&
    !["http:", "https:"].includes(new URL(fields.image).protocol)
  ) {
    errors.image = "Use an HTTP or HTTPS image URL."
  }
  if (fields.phone.length > 30) errors.phone = "Use 30 characters or fewer."
  if (fields.address.length > 300)
    errors.address = "Use 300 characters or fewer."
  return errors
}

export async function saveProfile(fields: ProfileFields) {
  const response = await fetch("/api/v1/users/me", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  })
  const body = (await response.json()) as {
    success: boolean
    data?: LiveUserProfile
    message?: string
  }
  if (!response.ok || !body.success || !body.data) {
    throw new Error(
      body.message || "Unable to save your profile. Please try again."
    )
  }
  return body.data
}
