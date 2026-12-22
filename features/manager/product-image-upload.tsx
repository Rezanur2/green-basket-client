"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { CircleCheck, ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { uploadImageToImgBB } from "@/lib/actions/upload-image"
import { ALLOWED_IMAGE_TYPES, validateImage } from "@/lib/image-validation"

interface ImageProps {
  initialUrl?: string
  onChange: (imageUrl: string | null) => void
  onUploadingChange?: (uploading: boolean) => void
}

export function ProductImageUpload({
  initialUrl,
  onChange,
  onUploadingChange,
}: ImageProps) {
  const input = useRef<HTMLInputElement>(null)
  const uploadIdRef = useRef(0)
  const [preview, setPreview] = useState(initialUrl)
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview)
    }
  }, [preview])

  async function selectImage(file: File) {
    if (uploading) return

    uploadIdRef.current += 1
    const currentUploadId = uploadIdRef.current

    onChange(null)
    setUploaded(false)

    const validationError = validateImage(file)
    if (validationError) {
      setPreview(undefined)
      setError(validationError)
      return
    }

    setError("")
    setPreview(URL.createObjectURL(file))
    setUploading(true)
    onUploadingChange?.(true)

    try {
      const imageUrl = await uploadImageToImgBB(file)
      if (currentUploadId !== uploadIdRef.current) return
      onChange(imageUrl)
      setUploaded(true)
    } catch (err) {
      if (currentUploadId !== uploadIdRef.current) return
      const message =
        err instanceof Error ? err.message : "Image upload failed."
      onChange(null)
      setPreview(undefined)
      setUploaded(false)
      setError(message)
    } finally {
      if (currentUploadId === uploadIdRef.current) {
        setUploading(false)
        onUploadingChange?.(false)
      }
    }
  }

  function clearImage(message: string) {
    uploadIdRef.current += 1
    setUploading(false)
    onUploadingChange?.(false)
    setPreview(undefined)
    setUploaded(false)
    onChange(null)
    setError(message)
  }

  return (
    <section className="min-w-0 rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <h2 className="font-semibold">Product image</h2>
      <input
        ref={input}
        hidden
        type="file"
        disabled={uploading}
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void selectImage(file)
          event.target.value = ""
        }}
      />
      {preview ? (
        <>
          <div className="relative mt-4 aspect-square overflow-hidden rounded-xl border bg-muted/30">
            <Image
              unoptimized
              fill
              src={preview}
              alt="Product preview"
              className="object-contain"
              onError={() =>
                clearImage(
                  "This image could not be opened. Choose another file."
                )
              }
            />
            {uploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/75 text-sm font-medium backdrop-blur-xs">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span>Uploading image...</span>
              </div>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              className="h-10"
              onClick={() => input.current?.click()}
            >
              <RefreshCw className={uploading ? "animate-spin" : undefined} />
              {uploading ? "Uploading..." : "Replace"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={uploading}
              className="h-10"
              onClick={() => clearImage("Choose a product image.")}
            >
              <Trash2 /> Remove
            </Button>
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          className="mt-4 flex aspect-square max-h-80 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/35 bg-primary/5 p-4 text-sm font-medium text-secondary transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 dark:text-primary"
        >
          <span className="grid size-14 place-items-center rounded-2xl bg-primary/10">
            {uploading ? (
              <Loader2 className="size-7 animate-spin" />
            ) : (
              <ImagePlus className="size-7" />
            )}
          </span>
          {uploading ? "Uploading image..." : "Choose image"}
        </button>
      )}
      {uploaded && !error && !uploading && (
        <p
          role="status"
          className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#0C5935] dark:text-accent"
        >
          <CircleCheck
            className="size-4 shrink-0 text-[#16834A] dark:text-accent"
            aria-hidden="true"
          />
          <span>Image uploaded successfully</span>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Use a square JPG, PNG or WebP image (max 4 MB). For best results, choose
        800 × 800 pixels or larger.
      </p>
    </section>
  )
}
