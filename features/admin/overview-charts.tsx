import { Card } from "@/components/ui/card"
import {
  formatBdtMinor,
  ORDER_STATUS_LABELS,
} from "@/features/orders/order-formatters"
import type { AdminAnalytics } from "./admin-analytics"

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

function RevenueArea({ series }: { series: AdminAnalytics["revenueSeries"] }) {
  if (!series.length) {
    return (
      <p className="m-auto py-16 text-muted-foreground">
        No payment activity yet.
      </p>
    )
  }

  // S18 returns only dates with activity, sorted in UTC.
  const first = Date.parse(series[0].date)
  const last = Date.parse(series[series.length - 1].date)
  const peak = series.reduce(
    (max, point) => Math.max(max, point.revenueMinor),
    0
  )
  // Round the axis up without rounding the payment amounts.
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, peak / 4)))
  const step = Math.ceil(peak / 4 / magnitude) * magnitude
  const revenueByDay = new Map(
    series.map(({ date, revenueMinor }) => [Date.parse(date), revenueMinor])
  )
  const dayMs = 24 * 60 * 60 * 1000
  const points = []
  for (let date = first; date <= last; date += dayMs) {
    const revenueMinor = revenueByDay.get(date) ?? 0
    points.push({
      date,
      revenueMinor,
      x: first === last ? 50 : (100 * (date - first)) / (last - first),
      y: step ? 100 - (25 * revenueMinor) / step : 100,
    })
  }
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ")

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
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute size-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gross-fill" x2="0" y2="1">
              <stop stopColor="var(--chart-1)" stopOpacity="0.24" />
              <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {(step ? [0, 25, 50, 75, 100] : [100]).map((y) => (
            <line
              key={y}
              x2="100"
              y1={y}
              y2={y}
              className="stroke-border"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {points.length > 1 && (
            <>
              <polygon
                points={`0,100 ${line} 100,100`}
                fill="url(#gross-fill)"
              />
              <polyline
                points={line}
                fill="none"
                className="stroke-chart-1"
                strokeWidth="2.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        {points.map(({ date, x, y, revenueMinor }) => (
          <span
            key={date}
            tabIndex={0}
            className="group/point absolute grid size-5 -translate-1/2 place-items-center rounded-full hover:z-10 focus:z-10 focus-visible:outline-ring"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span
              className={`rounded-full bg-chart-1 ${points.length > 30 ? "size-1" : "size-2 ring-2 ring-card"}`}
            />
            <span
              className="pointer-events-none absolute bottom-full w-max rounded-md bg-foreground px-2.5 py-1.5 text-background opacity-0 group-hover/point:opacity-100 group-focus/point:opacity-100"
              style={{ left: "50%", transform: `translateX(-${x}%)` }}
            >
              {dateLabel.format(date)}
              <strong className="block">{formatBdtMinor(revenueMinor)}</strong>
            </span>
          </span>
        ))}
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

export function RevenueTrend({
  series,
  revenue,
}: {
  series: AdminAnalytics["revenueSeries"]
  revenue: AdminAnalytics["revenue"]
}) {
  const totals = [
    { label: "Gross revenue", value: revenue.grossRevenueMinor },
    { label: "Refunds", value: revenue.refundsMinor },
    { label: "Net revenue", value: revenue.netRevenueMinor },
  ]
  return (
    <Card className="@container min-w-0 p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Revenue trend</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Daily gross revenue in BDT · UTC
        </p>
      </div>
      <RevenueArea series={series} />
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

const statusColors = {
  PENDING: "var(--chart-4)",
  CONFIRMED: "var(--chart-2)",
  PROCESSING: "#5383CF",
  READY_FOR_DELIVERY: "var(--chart-3)",
  OUT_FOR_DELIVERY: "#9573C8",
  DELIVERED: "var(--chart-1)",
  CANCELLED: "var(--destructive)",
}

export function OrderDistribution({
  series,
}: {
  series: AdminAnalytics["orderStatusSeries"]
}) {
  const total = series.reduce((sum, item) => sum + item.count, 0)
  let offset = 0
  const segments: string[] = []
  for (const { status, count } of series) {
    const start = offset
    offset += total ? (count / total) * 100 : 0
    segments.push(`${statusColors[status]} ${start}% ${offset}%`)
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold tracking-tight">Orders by status</h2>
      {total === 0 ? (
        <p className="m-auto py-16 text-muted-foreground">
          No orders to display yet.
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
              <span className="text-xs text-muted-foreground">Orders</span>
            </div>
          </div>
          <dl className="divide-y border-t text-[13px]">
            {series.map(({ status, count }) => (
              <div
                key={status}
                className="flex items-center justify-between gap-2 py-1.5 last:pb-0"
              >
                <dt className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: statusColors[status] }}
                  />
                  {ORDER_STATUS_LABELS[status]}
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
