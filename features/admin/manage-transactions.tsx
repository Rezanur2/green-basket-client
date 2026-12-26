"use client"

import { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  RefreshCw,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import {
  canRetryRefund,
  fetchTransactions,
  retryRefund,
  statusLabel,
  transactionStatuses,
  type Transaction,
  type TransactionPage,
  type TransactionQuery,
} from "./transaction-api"
import { TransactionTable } from "./transaction-table"

const initialQuery: TransactionQuery = {
  page: 1,
  status: "ALL",
  type: "ALL",
  search: "",
}
const typeLabels = { ALL: "All types", CHARGE: "Charge", REFUND: "Refund" }

export function ManageTransactions() {
  const [query, setQuery] = useState(initialQuery)
  const [searchInput, setSearchInput] = useState("")
  const [result, setResult] = useState<{
    query: TransactionQuery
    page: TransactionPage | null
  } | null>(null)
  const [target, setTarget] = useState<Transaction | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const retryInProgress = useRef(false)
  const loading = result?.query !== query
  const page = result?.page
  const filtered =
    query.status !== "ALL" || query.type !== "ALL" || Boolean(query.search)

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      setQuery((current) =>
        current.search === trimmed
          ? current
          : { ...current, search: trimmed, page: 1 }
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetchTransactions(query, controller.signal)
        if (controller.signal.aborted) return
        // A successful retry can remove the last failed refund on this page.
        if (query.page > response.meta.totalPages) {
          setQuery((current) =>
            current === query
              ? { ...current, page: response.meta.totalPages }
              : current
          )
          return
        }
        setResult({ query, page: response })
      } catch {
        if (!controller.signal.aborted) setResult({ query, page: null })
      }
    }
    void load()
    return () => controller.abort()
  }, [query])

  function refresh() {
    setQuery((current) => ({ ...current }))
  }

  async function confirmRetry() {
    if (!target || !canRetryRefund(target) || retryInProgress.current) return
    retryInProgress.current = true
    setSubmitting(true)
    try {
      const { data, message } = await retryRefund(target.orderId)
      const order = `Order #${target.orderNumber}`
      switch (data.paymentStatus) {
        case "REFUNDED":
          toast.success(`${order} has been refunded.`, { description: message })
          break
        case "REFUND_PENDING":
          toast.info(`${order} refund is pending confirmation.`, {
            description: message,
          })
          break
        case "REFUND_FAILED":
          toast.error(`${order} refund failed.`)
          break
        default:
          toast.warning(
            "Refund outcome unknown. Check the updated transactions."
          )
      }
    } catch (error) {
      toast.error(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : "Refund outcome unknown. Check the updated transactions before retrying."
      )
    } finally {
      refresh()
      setTarget(null)
      setSubmitting(false)
      retryInProgress.current = false
    }
  }

  return (
    <div className="@container min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">
            Manage Transactions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review payments and refunds for each customer order.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 gap-2"
          disabled={loading || submitting}
          aria-busy={loading}
          onClick={refresh}
        >
          <RefreshCw
            aria-hidden="true"
            className={loading ? "motion-safe:animate-spin" : undefined}
          />
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
        <div className="relative min-w-0 flex-[1_1_16rem]">
          <Search
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search by transaction ID, order number, or customer name"
            placeholder="Search by transaction ID, order # or customer"
            className="pl-9 max-sm:h-10 md:text-[13px]"
          />
        </div>
        <Select<TransactionQuery["status"]>
          modal={false}
          value={query.status}
          onValueChange={(status) => {
            if (status) setQuery({ ...query, status, page: 1 })
          }}
        >
          <SelectTrigger
            aria-label="Payment status"
            className="w-full @md:w-48"
          >
            <SelectValue>
              {query.status === "ALL"
                ? "All payment statuses"
                : statusLabel(query.status)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            <SelectItem value="ALL">All payment statuses</SelectItem>
            {transactionStatuses.map((status) => (
              <SelectItem key={status} value={status}>
                {statusLabel(status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select<TransactionQuery["type"]>
          modal={false}
          value={query.type}
          onValueChange={(type) => {
            if (type) setQuery({ ...query, type, page: 1 })
          }}
        >
          <SelectTrigger
            aria-label="Transaction type"
            className="w-full @md:w-36"
          >
            <SelectValue>{typeLabels[query.type]}</SelectValue>
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            <SelectItem value="ALL">All types</SelectItem>
            <SelectItem value="CHARGE">Charge</SelectItem>
            <SelectItem value="REFUND">Refund</SelectItem>
          </SelectContent>
        </Select>
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("")
              setQuery(initialQuery)
            }}
          >
            Reset filters
          </Button>
        )}
        {!loading && page && (
          <span className="text-[13px] text-muted-foreground @xl:ml-auto">
            {page.meta.total}{" "}
            {page.meta.total === 1 ? "transaction" : "transactions"}
          </span>
        )}
      </div>

      {loading ? (
        <div
          role="status"
          aria-label="Loading transactions"
          className="space-y-3"
        >
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      ) : !page ? (
        <div role="alert" className="rounded-xl border bg-card p-8 text-center">
          <AlertCircle
            className="mx-auto size-7 text-destructive"
            aria-hidden="true"
          />
          <p className="my-3 text-sm">Unable to load transactions.</p>
          <Button variant="outline" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : page.data.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center">
          <ReceiptText
            className="mx-auto size-8 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm">
            {filtered
              ? "No transactions match these filters."
              : "No payment transactions are available."}
          </p>
          {filtered && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSearchInput("")
                setQuery(initialQuery)
              }}
            >
              Show all transactions
            </Button>
          )}
        </div>
      ) : (
        <>
          <TransactionTable transactions={page.data} onRetry={setTarget} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Page {page.meta.page} of {page.meta.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={query.page <= 1}
                onClick={() => setQuery({ ...query, page: query.page - 1 })}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={query.page >= page.meta.totalPages}
                onClick={() => setQuery({ ...query, page: query.page + 1 })}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}

      <AlertDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !retryInProgress.current) setTarget(null)
        }}
      >
        <AlertDialogContent className="wrap-anywhere">
          <AlertDialogHeader>
            <AlertDialogTitle>Retry refund?</AlertDialogTitle>
            <AlertDialogDescription>
              {target &&
                `Check the existing refund for order #${target.orderNumber} and retry its allocated amount of ${formatBdtMinor(target.amountMinor)} only if eligible. Other orders in this checkout are unaffected.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={submitting} onClick={confirmRetry}>
              {submitting ? "Checking refund…" : "Confirm retry"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
