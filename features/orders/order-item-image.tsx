import Image from "next/image"
import { Package } from "lucide-react"

export function OrderItemImage({ imageUrl }: { imageUrl: string }) {
  return (
    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
      {imageUrl ? (
        <Image src={imageUrl} alt="" width={40} height={40} className="size-full object-cover" />
      ) : (
        <Package className="size-4 text-muted-foreground" aria-hidden="true" />
      )}
    </div>
  )
}
