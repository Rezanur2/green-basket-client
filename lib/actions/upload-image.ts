"use server"

import { cookies } from "next/headers"
import type { LiveUserProfile } from "@/features/dashboard/dashboard-shell"
import { validateImage } from "@/lib/image-validation"

const apiServer = process.env.API_SERVER_URL || "http://localhost:5000"

async function hasValidImageSignature(file: File) {
  const buffer = Buffer.from(await file.slice(0, 12).arrayBuffer())
  const signature = buffer.toString("hex")

  if (file.type === "image/jpeg") {
    return signature.startsWith("ffd8ff")
  }

  if (file.type === "image/png") {
    return signature.startsWith("89504e470d0a1a0a")
  }

  if (file.type === "image/webp") {
    return (
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    )
  }

  return false
}

async function verifyActiveManager() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  if (!cookieHeader) {
    throw new Error("Unauthorized. Please sign in first.")
  }

  const meRes = await fetch(`${apiServer}/api/v1/users/me`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  })

  if (!meRes.ok) {
    throw new Error("Unauthorized. Please sign in again.")
  }

  const body = (await meRes.json()) as { data?: LiveUserProfile }
  const user = body.data

  if (
    !user ||
    user.role !== "MANAGER" ||
    user.managerStatus !== "ACTIVE" ||
    !user.assignedStoreId ||
    !user.assignedStore ||
    user.assignedStore.id !== user.assignedStoreId ||
    user.assignedStore.isActive !== true
  ) {
    throw new Error(
      "Only active Store Managers with an active assigned store can upload product images."
    )
  }
}

export async function uploadImageToImgBB(file: File): Promise<string> {
  await verifyActiveManager()

  const validationError = validateImage(file)
  if (validationError) {
    throw new Error(validationError)
  }

  if (!(await hasValidImageSignature(file))) {
    throw new Error("Invalid image file. Upload a real JPG, PNG or WebP image.")
  }

  const apiKey = process.env.IMGBB_API_KEY
  if (!apiKey) {
    throw new Error("ImgBB API key is not configured.")
  }

  const formData = new FormData()
  formData.append("image", file)

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: "POST",
    body: formData,
  })

  const data = (await res.json()) as {
    success?: boolean
    data?: { url?: string }
  }

  if (!res.ok || !data?.success || !data?.data?.url) {
    throw new Error("Image upload failed")
  }

  return data.data.url
}
