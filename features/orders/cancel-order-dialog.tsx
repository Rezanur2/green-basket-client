"use client"

import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import type { CustomerOrderListItem } from "@/types/order"

export function showCancellationFeedback(order: CustomerOrderListItem) {
  const message = `Order #${order.orderNumber} cancelled.`
  if (order.paymentStatus === "REFUND_FAILED") {
    toast.warning(message, {
      description: "The refund failed. An administrator can retry it.",
    })
  } else if (order.paymentStatus === "REFUND_PENDING") {
    toast.success(message, { description: "The refund is pending confirmation." })
  } else if (order.paymentStatus === "REFUNDED") {
    toast.success(message, { description: "The refund is complete." })
  } else {
    toast.success(message)
  }
}

export function isCustomerOrderCancellable(order: CustomerOrderListItem) {
  if (order.orderStatus === "CANCELLED" || order.orderStatus === "DELIVERED") {
    return false
  }
  if (order.paymentMethod === "COD") {
    return (
      order.paymentStatus === "UNPAID" &&
      (order.orderStatus === "PENDING" || order.orderStatus === "CONFIRMED")
    )
  }
  if (order.paymentMethod === "STRIPE") {
    if (order.paymentStatus === "PAID") {
      return (
        order.orderStatus === "PENDING" || order.orderStatus === "CONFIRMED"
      )
    }
    return order.paymentStatus === "UNPAID" && order.stockState === "RESERVED"
  }
  return false
}

export function CancelOrderDialog({
  order,
  open,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: {
  order: CustomerOrderListItem | null
  open: boolean
  isSubmitting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  if (!order) return null

  const isUnpaidStripeGroup =
    order.paymentMethod === "STRIPE" && order.paymentStatus === "UNPAID"
  const isPaidStripeRefund =
    order.paymentMethod === "STRIPE" && order.paymentStatus === "PAID"

  const title = isUnpaidStripeGroup
    ? `Cancel unpaid Stripe checkout for order #${order.orderNumber}?`
    : `Cancel order #${order.orderNumber}?`

  const description = isUnpaidStripeGroup
    ? "This will cancel the entire unpaid Stripe checkout group (including any other stores in the same checkout), expire the payment session, and release all reserved stock."
    : isPaidStripeRefund
      ? `This will cancel only order #${order.orderNumber} from ${order.storeName} (other stores in your checkout stay active) and start an allocated refund of ${formatBdtMinor(order.totalMinor)} including its delivery fee.`
      : `This will cancel only order #${order.orderNumber} from ${order.storeName} and return the items to the store’s inventory.`

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto wrap-anywhere">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>Keep order</AlertDialogCancel>
          <AlertDialogAction
            disabled={isSubmitting}
            onClick={(event) => {
              event.preventDefault()
              onConfirm()
            }}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {isSubmitting
              ? "Cancelling..."
              : isUnpaidStripeGroup
                ? "Cancel checkout group"
                : "Confirm cancellation"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
