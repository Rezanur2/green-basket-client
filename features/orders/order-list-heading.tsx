import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface OrderListHeadingProps {
  title: string
  isLoading: boolean
  refreshOrders: () => void
}

export function OrderListHeading({ title, isLoading, refreshOrders }: OrderListHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isLoading}
        aria-busy={isLoading}
        onClick={refreshOrders}
        className="h-9 gap-1.5"
      >
        <RefreshCw className={isLoading ? "motion-safe:animate-spin" : undefined} aria-hidden="true" />
        Refresh
      </Button>
    </div>
  )
}
