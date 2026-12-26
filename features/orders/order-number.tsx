"use client"

import { Copy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function OrderNumber({ orderNumber }: { orderNumber: string }) {
  const displayOrderNumber =
    orderNumber.length > 20
      ? `${orderNumber.slice(0, 13)}…${orderNumber.slice(-5)}`
      : orderNumber

  async function copyOrderNumber() {
    try {
      await navigator.clipboard.writeText(orderNumber)
      toast.success("Order ID copied.")
    } catch {
      toast.error("Unable to copy Order ID.")
    }
  }

  return (
    <div className="inline-flex items-center gap-1 whitespace-nowrap">
      <span title={`#${orderNumber}`} className="font-mono text-xs font-medium">
        #{displayOrderNumber}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy order ID ${orderNumber}`}
        title="Copy order ID"
        className="text-muted-foreground"
        onClick={copyOrderNumber}
      >
        <Copy className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  )
}
