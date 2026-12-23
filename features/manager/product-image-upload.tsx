"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import {
  CircleCheck,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { uploadImageToImgBB } from "@/lib/actions/upload-image"
import { ALLOWED_IMAGE_TYPES, validateImage } from "@/lib/image-validation"

const MAX_IMAGES = 4

interface ProductImageUploadProps {
  images: string[]
  onChange: Dispatch<SetStateAction<string[]>>
  onUploadingChange?: (uploading: boolean) => void
}

export function ProductImageUpload({
  images,
  onChange,
  onUploadingChange,
}: ProductImageUploadProps) {
  const addInputRef = useRef<HTMLInputElement>(null)
  const replaceInputRef = useRef<HTMLInputElement>(null)
  const uploadIdRef = useRef(0)

  const [selectedIndex, setSelectedIndex] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [progressText, setProgressText] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [error, setError] = useState("")

  const activeIndex = Math.min(selectedIndex, Math.max(0, images.length - 1))
  const activeUrl = images[activeIndex]

  useEffect(() => {
    return () => {
      uploadIdRef.current += 1
    }
  }, [])

  function startUpload(message: string) {
    setError("")
    setSuccessMessage("")
    setUploading(true)
    setProgressText(message)
    onUploadingChange?.(true)
  }

  function finishUpload() {
    setUploading(false)
    setProgressText("")
    onUploadingChange?.(false)
  }

  async function handleAddFiles(fileList: FileList | null) {
    if (!fileList?.length || uploading) return

    const files = Array.from(fileList)
    const remaining = MAX_IMAGES - images.length

    if (remaining <= 0) {
      setSuccessMessage("")
      setError("Maximum 4 product images allowed.")
      return
    }

    if (files.length > remaining) {
      setSuccessMessage("")
      setError(
        `You can add up to ${remaining} more ${remaining === 1 ? "image" : "images"} (maximum 4).`
      )
      return
    }

    for (const file of files) {
      const validationError = validateImage(file)
      if (validationError) {
        setSuccessMessage("")
        setError(validationError)
        return
      }
    }

    uploadIdRef.current += 1
    const currentUploadId = uploadIdRef.current

    startUpload(`Uploading 1 of ${files.length}...`)

    const knownUrls = new Set(images)
    let uploadedCount = 0
    let duplicateSkipped = 0

    try {
      for (let i = 0; i < files.length; i += 1) {
        if (currentUploadId !== uploadIdRef.current) return
        setProgressText(`Uploading ${i + 1} of ${files.length}...`)

        const imageUrl = await uploadImageToImgBB(files[i])
        if (currentUploadId !== uploadIdRef.current) return

        if (knownUrls.has(imageUrl)) {
          duplicateSkipped += 1
          continue
        }

        knownUrls.add(imageUrl)
        uploadedCount += 1
        onChange((prev) => [...prev, imageUrl])
      }

      if (duplicateSkipped > 0) {
        setError(
          uploadedCount > 0
            ? `${uploadedCount} of ${files.length} images uploaded. Duplicate image URL is not allowed.`
            : "Duplicate image URL is not allowed."
        )
      } else if (uploadedCount > 0) {
        setSuccessMessage(
          uploadedCount === 1
            ? "Image uploaded successfully"
            : `${uploadedCount} images uploaded successfully`
        )
      }
    } catch (err) {
      if (currentUploadId !== uploadIdRef.current) return

      const message =
        err instanceof Error ? err.message : "Image upload failed."

      setError(
        uploadedCount > 0
          ? `${uploadedCount} of ${files.length} images uploaded. ${message} Please retry the remaining images.`
          : message
      )
    } finally {
      if (currentUploadId === uploadIdRef.current) {
        finishUpload()
      }
    }
  }

  async function handleReplaceFile(file: File | undefined) {
    if (!file || uploading || !activeUrl) return

    const validationError = validateImage(file)
    if (validationError) {
      setSuccessMessage("")
      setError(validationError)
      return
    }

    uploadIdRef.current += 1
    const currentUploadId = uploadIdRef.current
    const targetIndex = activeIndex

    startUpload("Replacing image...")

    try {
      const imageUrl = await uploadImageToImgBB(file)
      if (currentUploadId !== uploadIdRef.current) return

      if (images.some((url, idx) => idx !== targetIndex && url === imageUrl)) {
        setError("Duplicate image URL is not allowed.")
        return
      }

      onChange((prev) =>
        prev.map((url, idx) => (idx === targetIndex ? imageUrl : url))
      )
      setSuccessMessage("Image uploaded successfully")
    } catch (err) {
      if (currentUploadId !== uploadIdRef.current) return
      setError(err instanceof Error ? err.message : "Image upload failed.")
    } finally {
      if (currentUploadId === uploadIdRef.current) {
        finishUpload()
      }
    }
  }

  function handleRemove() {
    if (uploading || !activeUrl) return
    setError("")
    setSuccessMessage("")
    onChange((prev) => prev.filter((_, idx) => idx !== activeIndex))
    setSelectedIndex((prev) => Math.max(0, prev - 1))
  }

  function handleSetAsCover() {
    if (uploading || activeIndex === 0 || !activeUrl) return
    setError("")
    onChange((prev) => {
      const target = prev[activeIndex]
      if (!target) return prev
      return [target, ...prev.filter((_, idx) => idx !== activeIndex)]
    })
    setSelectedIndex(0)
  }

  return (
    <section className="min-w-0 rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Product images</h2>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {images.length}/{MAX_IMAGES} Photos
        </span>
      </div>

      <input
        ref={addInputRef}
        hidden
        multiple
        type="file"
        disabled={uploading}
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={(event) => {
          void handleAddFiles(event.target.files)
          event.target.value = ""
        }}
      />

      <input
        ref={replaceInputRef}
        hidden
        type="file"
        disabled={uploading}
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={(event) => {
          void handleReplaceFile(event.target.files?.[0])
          event.target.value = ""
        }}
      />

      {activeUrl ? (
        <>
          <div className="relative mt-4 h-48 overflow-hidden rounded-xl border bg-muted/30">
            <Image
              unoptimized
              fill
              src={activeUrl}
              alt={`Product preview ${activeIndex + 1}`}
              className="object-contain"
            />
            {activeIndex === 0 && (
              <span className="absolute top-2 left-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-xs">
                Cover
              </span>
            )}
            {uploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/75 text-sm font-medium backdrop-blur-xs">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span>{progressText || "Uploading image..."}</span>
              </div>
            )}
          </div>

          <div
            role="list"
            aria-label="Uploaded product images"
            className="mt-3 flex flex-wrap gap-2"
          >
            {images.map((url, idx) => {
              const isSelected = idx === activeIndex
              return (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  disabled={uploading}
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`Select image ${idx + 1}${idx === 0 ? " (cover)" : ""}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={`relative size-14 shrink-0 overflow-hidden rounded-lg border bg-muted/30 transition-all focus-visible:outline-2 focus-visible:outline-ring ${
                    isSelected
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                      : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    unoptimized
                    fill
                    src={url}
                    alt=""
                    className="object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute inset-x-0 bottom-0 bg-primary/90 py-0.5 text-center text-[9px] font-semibold text-primary-foreground">
                      Cover
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {images.length < MAX_IMAGES && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => addInputRef.current?.click()}
              >
                <Plus /> Add
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => replaceInputRef.current?.click()}
            >
              <RefreshCw className={uploading ? "animate-spin" : undefined} />
              Replace
            </Button>
            {activeIndex > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={handleSetAsCover}
              >
                <Star /> Set as cover
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={uploading}
              onClick={handleRemove}
            >
              <Trash2 /> Remove
            </Button>
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => addInputRef.current?.click()}
          className="mt-4 flex h-44 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/35 bg-primary/5 p-4 text-sm font-medium text-secondary transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 sm:h-48 dark:text-primary"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10">
            {uploading ? (
              <Loader2 className="size-6 animate-spin" />
            ) : (
              <ImagePlus className="size-6" />
            )}
          </span>
          <span>{uploading ? progressText || "Uploading..." : "Choose images"}</span>
        </button>
      )}

      {successMessage && !error && !uploading && (
        <p
          role="status"
          className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#0C5935] dark:text-accent"
        >
          <CircleCheck
            className="size-4 shrink-0 text-[#16834A] dark:text-accent"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Upload 1 to 4 JPG, PNG or WebP images (max 4 MB each). The first photo
        is your cover image.
      </p>
    </section>
  )
}
