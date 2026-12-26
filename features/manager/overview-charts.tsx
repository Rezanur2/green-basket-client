import { Card } from "@/components/ui/card"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import type { ManagerAnalytics } from "./manager-analytics"

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})
const axisLabel = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
})

function SalesBars({ series }: { series: ManagerAnalytics["salesSeries"] }) {
  if (!series.length) {
    return (
      <p className="m-auto py-16 text-muted-foreground">
        No sales activity yet.
      </p>
    )
  }

  // S18 returns dates with orders or payments in ascending UTC order.
  const first = Date.parse(series[0].date)
  const last = Date.parse(series[series.length - 1].date)
  const salesByDate = new Map(
    series.map(({ date, salesMinor }) => [Date.parse(date), salesMinor])
  )
  const dayMs = 24 * 60 * 60 * 1000
  const days = []
  for (let date = first; date <= last; date += dayMs) {
    days.push({ date, amount: salesByDate.get(date) ?? 0 })
  }

  const peak = days.reduce((max, day) => Math.max(max, day.amount), 0)
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, peak / 4)))
  const step = Math.ceil(peak / 4 / magnitude) * magnitude

  return (
    <div className="mt-4 mb-8 flex min-h-44 flex-1 gap-3 text-xs text-muted-foreground">
      <div
        className={`flex flex-col text-right tabular-nums ${step ? "justify-between" : "justify-end"}`}
      >
        {(step ? [4, 3, 2, 1, 0] : [0]).map((tick) => (
          <span key={tick} className="-my-2">
            {axisLabel.format((tick * step) / 100)}
          </span>
        ))}
      </div>
      <div className="relative flex-1">
        {[0, 25, 50, 75, 100].map((top) => (
          <div
            key={top}
            className="absolute w-full border-t"
            style={{ top: top + "%" }}
          />
        ))}
        <div className="absolute inset-0 flex">
          {days.map(({ date, amount }, index) => (
            <div
              key={date}
              tabIndex={0}
              className="group/bar relative flex min-w-0 flex-1 items-end justify-center rounded-sm hover:z-10 focus:z-10 focus-visible:outline-ring"
            >
              <div
                className="w-2/3 max-w-14 rounded-t bg-chart-1 group-hover/bar:bg-chart-2 group-focus/bar:bg-chart-2"
                style={{ height: step ? `${(25 * amount) / step}%` : 0 }}
              />
              <span
                className="pointer-events-none absolute bottom-full left-1/2 mb-1 w-max rounded-md bg-foreground px-2.5 py-1.5 text-background opacity-0 group-hover/bar:opacity-100 group-focus/bar:opacity-100"
                style={{
                  transform: `translateX(-${(100 * (index + 0.5)) / days.length}%)`,
                }}
              >
                {dateLabel.format(date)}
                <strong className="block">{formatBdtMinor(amount)}</strong>
              </span>
            </div>
          ))}
        </div>
        {!peak && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="bg-card px-2">No paid sales yet.</span>
          </p>
        )}
        <div className="absolute top-full mt-3 flex w-full justify-between">
          <span className={first === last ? "mx-auto" : ""}>
            {dateLabel.format(first)}
          </span>
          {last !== first && <span>{dateLabel.format(last)}</span>}
        </div>
      </div>
    </div>
  )
}

export function SalesSummary({
  series,
  revenue,
}: {
  series: ManagerAnalytics["salesSeries"]
  revenue: ManagerAnalytics["revenue"]
}) {
  const totals = [
    { label: "Gross sales", value: revenue.grossSalesMinor },
    { label: "Refunds", value: revenue.refundsMinor },
    { label: "Net sales", value: revenue.netSalesMinor },
  ]
  return (
    <Card className="@container min-w-0 p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Sales summary</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Daily gross sales in BDT · UTC
        </p>
      </div>
      <SalesBars series={series} />
      <dl className="mt-2 grid gap-3 border-t pt-4 @md:grid-cols-3">
        {totals.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-wrap items-center justify-between gap-1 last:text-secondary @md:block dark:last:text-primary"
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold wrap-anywhere tabular-nums @md:mt-1 @xl:text-base">
              {formatBdtMinor(value)}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

const inventoryStates = {
  HEALTHY: { label: "Healthy", range: "6+ units", color: "var(--chart-1)" },
  LOW_STOCK: {
    label: "Low stock",
    range: "1–5 units",
    color: "var(--chart-4)",
  },
  OUT_OF_STOCK: {
    label: "Out of stock",
    range: "0 units",
    color: "var(--destructive)",
  },
}

export function InventoryHealth({
  series,
}: {
  series: ManagerAnalytics["inventorySeries"]
}) {
  const total = series.reduce((sum, item) => sum + item.count, 0)
  const segments: string[] = []
  let offset = 0
  for (const { state, count } of series) {
    if (!count) continue
    const start = offset
    offset += (count / total) * 100
    segments.push(`${inventoryStates[state].color} ${start}% ${offset}%`)
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-tight">Inventory health</h2>
      {!total ? (
        <p className="m-auto py-16 text-muted-foreground">
          No products in this store yet.
        </p>
      ) : (
        <>
          <div
            className="m-auto grid size-40 place-items-center rounded-full"
            style={{ background: `conic-gradient(${segments.join(", ")})` }}
          >
            <div className="flex size-30 flex-col items-center justify-center rounded-full bg-card">
              <strong className="text-xl font-semibold tabular-nums">
                {total.toLocaleString("en-BD")}
              </strong>
              <span className="text-xs text-muted-foreground">Products</span>
            </div>
          </div>
          <dl className="divide-y border-t text-[13px]">
            {series.map(({ state, count }) => (
              <div
                key={state}
                className="flex items-center justify-between gap-2 py-2.5 last:pb-0"
              >
                <dt className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: inventoryStates[state].color }}
                  />
                  {inventoryStates[state].label}
                  <span className="text-xs text-muted-foreground">
                    {inventoryStates[state].range}
                  </span>
                </dt>
                <dd className="font-semibold tabular-nums">
                  {count.toLocaleString("en-BD")}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  )
}
