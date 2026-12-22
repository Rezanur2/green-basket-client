export const MAX_IMAGE_BYTES = 4 * 1024 * 1024

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
]

export function validateImage(file: File) {
  if (!(file instanceof File) || file.size <= 0) {
    return "Choose a valid product image."
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Choose a JPG, PNG or WebP image."
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 4 MB or smaller."
  }

  return null
}
