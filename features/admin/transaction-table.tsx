import { Copy, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { OrderNumber } from "@/features/orders/order-number"
import {
  formatBdtMinor,
  formatOrderDate,
  getPaymentStatusBadgeClass,
} from "@/features/orders/order-formatters"
import {
  canRetryRefund,
  statusLabel,
  type Transaction,
} from "./transaction-api"

const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
})

function TransactionId({ value }: { value: string | null }) {
  if (!value?.trim()) return <span>—</span>

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="font-mono select-all">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Copy transaction ID"
        aria-label={`Copy transaction ID ${value}`}
        className="shrink-0 text-muted-foreground"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            toast.success("Transaction ID copied.")
          } catch {
            toast.error("Unable to copy transaction ID.")
          }
        }}
      >
        <Copy className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  )
}

export function TransactionTable({
  transactions,
  onRetry,
}: {
  transactions: Transaction[]
  onRetry: (transaction: Transaction) => void
}) {
  return (
    <div className="@[58rem]:overflow-x-auto @[58rem]:rounded-xl @[58rem]:border">
      <table
        aria-label="Payment transactions"
        className="block w-full text-left text-[13px] @[58rem]:table @[58rem]:bg-card"
      >
        <thead className="hidden border-b bg-muted/30 text-xs text-muted-foreground @[58rem]:table-header-group [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium">
          <tr>
            <th>Transaction ID</th>
            <th>Order number</th>
            <th>Customer</th>
            <th>Amount</th>
            <th>Payment status</th>
            <th>Type / Provider</th>
            <th>Recorded</th>
          </tr>
        </thead>
        <tbody className="grid gap-3 @2xl:grid-cols-2 @[58rem]:table-row-group @[58rem]:divide-y">
          {transactions.map((record) => (
            <tr
              key={record.id}
              className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border bg-card p-4 @[58rem]:table-row @[58rem]:rounded-none @[58rem]:border-x-0 @[58rem]:border-t-0 @[58rem]:last:border-b-0 @[58rem]:hover:bg-muted/20 @[58rem]:[&_td]:px-3 @[58rem]:[&_td]:py-3"
            >
              <td className="order-5 w-full border-t pt-2 text-xs wrap-anywhere @[58rem]:w-auto @[58rem]:max-w-44 @[58rem]:border-0">
                <span className="mr-2 text-muted-foreground @[58rem]:hidden">
                  Transaction ID
                </span>
                <TransactionId value={record.transactionId} />
              </td>
              <td>
                <OrderNumber orderNumber={record.orderNumber} />
              </td>
              <td className="order-2 w-full font-medium wrap-anywhere @[58rem]:w-auto @[58rem]:max-w-40">
                {record.customerName}
              </td>
              <td className="order-1 ml-auto font-semibold whitespace-nowrap tabular-nums">
                {formatBdtMinor(record.amountMinor)}
              </td>
              <td className="order-3">
                <div className="flex flex-wrap items-center gap-2 @[58rem]:flex-col @[58rem]:items-start">
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${getPaymentStatusBadgeClass(record.status === "PENDING" ? "UNPAID" : record.status)}`}
                  >
                    {statusLabel(record.status)}
                  </span>
                  {canRetryRefund(record) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 px-2 text-xs"
                      onClick={() => onRetry(record)}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Retry Refund
                    </Button>
                  )}
                </div>
              </td>
              <td className="order-4 ml-auto whitespace-nowrap">
                {record.type === "CHARGE" ? "Charge" : "Refund"}
                <span className="ml-2 text-xs text-muted-foreground @[58rem]:ml-0 @[58rem]:block">
                  {record.provider === "STRIPE" ? "Stripe" : "COD"}
                </span>
              </td>
              <td className="order-6 w-full text-xs whitespace-nowrap text-muted-foreground @[58rem]:w-auto">
                <time dateTime={record.recordedAt}>
                  {formatOrderDate(record.recordedAt)}
                  <span className="ml-2 @[58rem]:ml-0 @[58rem]:block">
                    {time.format(new Date(record.recordedAt))}
                  </span>
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
