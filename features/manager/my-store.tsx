"use client"

import Link from "next/link"
import { useContext, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import {
  AlertCircle,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Package,
  PackageOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
  TriangleAlert,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AssignedStoreContext } from "@/features/dashboard/dashboard-shell"

interface Product {
  id: string
  name: string
  imageUrl: string
  category: string
  unit: string
  priceMinor: number
  discountPriceMinor?: number | null
  stock: number
}

interface InventoryProps {
  products?: Product[]
  loading?: boolean
  error?: string
  onRefresh?: () => void
}

const filters = [
  { label: "All products", icon: Boxes },
  { label: "In stock", icon: CircleCheck },
  { label: "Low stock", icon: TriangleAlert },
  { label: "Out of stock", icon: CircleX },
] as const

function stockStatus(stock: number) {
  if (stock === 0) return "Out of stock"
  if (stock <= 5) return "Low stock"
  return "In stock"
}

const badgeColors = {
  "In stock": "bg-primary/10 text-secondary dark:text-primary",
  "Low stock":
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "Out of stock": "bg-destructive/10 text-destructive",
}

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})
const PAGE_SIZE = 8

function ProductRow({ product }: { product: Product }) {
  const status = stockStatus(product.stock)
  const { name, priceMinor, discountPriceMinor } = product

  return (
    <tr className="grid grid-cols-2 items-center gap-3 rounded-xl border p-4 text-sm wrap-anywhere xl:table-row xl:border-x-0 xl:border-b-0 xl:[&>td]:px-3 xl:[&>td]:py-4">
      <td className="col-span-2 xl:pl-5!">
        <div className="flex items-center gap-3">
          <Avatar className="size-11 rounded-lg">
            <AvatarImage
              src={product.imageUrl}
              alt=""
              className="object-cover"
            />
            <AvatarFallback>
              <Package aria-hidden="true" />
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{name}</p>
            <p className="text-xs text-muted-foreground">{product.unit}</p>
          </div>
        </div>
      </td>
      <td className="text-muted-foreground">{product.category}</td>
      <td className="font-medium tabular-nums max-xl:text-right">
        {currency.format((discountPriceMinor ?? priceMinor) / 100)}
        {discountPriceMinor != null && (
          <del className="block text-xs text-muted-foreground">
            {currency.format(priceMinor / 100)}
          </del>
        )}
      </td>
      <td>{product.stock} units</td>
      <td className="max-xl:text-right">
        <span
          className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${badgeColors[status]}`}
        >
          {status}
        </span>
      </td>
      <td className="col-span-2 xl:pr-5!">
        <div className="grid grid-cols-2 gap-2 xl:flex xl:justify-end">
          <Button disabled variant="outline" className="max-xl:h-10">
            <Pencil /> Edit
          </Button>
          <Button disabled variant="destructive" className="max-xl:h-10">
            <Trash2 /> Delete
          </Button>
        </div>
      </td>
    </tr>
  )
}

export function MyStore({
  products,
  loading,
  error,
  onRefresh,
}: InventoryProps) {
  const store = useContext(AssignedStoreContext)
  const reduceMotion = useReducedMotion()
  const [filter, setFilter] =
    useState<(typeof filters)[number]["label"]>("All products")
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [page, setPage] = useState(1)

  if (!store?.isActive) return null

  // Only pass inventory from the manager's assigned store. Missing data is not zero stock.
  const categories = [...new Set(products?.map((product) => product.category))]
  const matches =
    products?.filter(
      (product) =>
        (filter === "All products" || stockStatus(product.stock) === filter) &&
        (!category || category === product.category) &&
        product.name.toLowerCase().includes(query.trim().toLowerCase())
    ) ?? []
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const start = (current - 1) * PAGE_SIZE
  const visible = matches.slice(start, start + PAGE_SIZE)
  const ready = products && !loading && !error

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Store
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium wrap-anywhere text-secondary dark:text-primary">
            <Store className="size-4 shrink-0" aria-hidden="true" />
            {store.name}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-10"
            disabled={!onRefresh || loading}
            onClick={onRefresh}
          >
            <RefreshCw
              className={loading ? "motion-safe:animate-spin" : undefined}
            />{" "}
            Refresh
          </Button>
          <Link
            href="/dashboard/manager/add-product"
            className={buttonVariants({ className: "h-10 px-4" })}
          >
            <Plus /> Add Product
          </Link>
        </div>
      </header>
      <section
        aria-label="Product inventory"
        className="overflow-hidden rounded-xl border bg-card shadow-xs"
      >
        <div className="space-y-4 p-4 sm:p-5">
          <div
            role="group"
            aria-label="Filter by stock"
            className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-4"
          >
            {filters.map(({ label, icon: Icon }) => {
              const selected = filter === label
              const count =
                label === "All products"
                  ? products?.length
                  : products?.filter((p) => stockStatus(p.stock) === label)
                      .length
              return (
                <motion.button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setFilter(selected ? "All products" : label)
                    setPage(1)
                  }}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className={`flex min-h-20 items-center justify-center gap-2 rounded-xl border px-2 py-3 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none sm:min-h-24 xl:justify-start xl:gap-3 xl:px-4 xl:text-left ${selected ? "border-primary bg-[#E8F4E7] text-secondary dark:bg-primary/10 dark:text-primary" : "bg-background hover:bg-primary/5"}`}
                >
                  <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-secondary md:grid dark:text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-2xl font-semibold tabular-nums sm:text-3xl">
                      {ready ? count : "—"}
                    </span>
                    <span className="text-xs font-medium sm:text-sm">
                      {label}
                    </span>
                  </span>
                </motion.button>
              )
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className="absolute top-3 left-3 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search products"
                placeholder="Search products"
                className="h-10 pl-9"
                disabled={!ready}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            <Select
              modal={false}
              disabled={!ready || !categories.length}
              value={category}
              onValueChange={(value) => {
                setCategory(value ?? "")
                setPage(1)
              }}
            >
              <SelectTrigger
                aria-label="Filter by category"
                className="h-10! w-full sm:w-48"
              >
                <SelectValue>{category || "All categories"}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end" alignItemWithTrigger={false}>
                <SelectItem value="">All categories</SelectItem>
                {categories.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {loading ? (
          <div
            role="status"
            className="space-y-3 border-t p-5 motion-safe:animate-pulse"
          >
            <span className="sr-only">Loading products</span>
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-14 rounded-lg bg-muted" />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="border-t p-8 text-center text-sm">
            <AlertCircle className="mx-auto mb-3 text-destructive" />
            {error}
            {onRefresh && (
              <Button
                variant="outline"
                className="mx-auto mt-3 flex"
                onClick={onRefresh}
              >
                Retry
              </Button>
            )}
          </div>
        ) : visible.length ? (
          <table
            aria-label="Products"
            className="block w-full table-fixed xl:table"
          >
            <thead className="hidden border-y bg-muted/60 text-left text-xs xl:table-header-group">
              <tr className="[&>th]:p-3">
                <th className="pl-5!">Product</th>
                <th>Category</th>
                <th>Price</th>
                <th className="w-24">Stock</th>
                <th className="w-32">Availability</th>
                <th className="w-52 pr-5! text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="grid gap-3 px-4 pb-4 md:grid-cols-2 xl:table-row-group">
              {visible.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </tbody>
          </table>
        ) : (
          <div role="status" className="border-t px-5 py-12 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
              <PackageOpen className="size-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-semibold">
              {!products
                ? "Inventory unavailable"
                : products.length
                  ? "No matching products"
                  : "No products yet"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {!products
                ? "Product counts and stock details will appear when inventory is connected."
                : products.length
                  ? "Try another search or filter."
                  : "Add your first product to start tracking stock."}
            </p>
          </div>
        )}
        <footer className="flex flex-col items-center justify-between gap-3 border-t px-3 py-4 text-sm sm:flex-row sm:px-5">
          <p className="text-muted-foreground tabular-nums">
            {ready
              ? `Showing ${matches.length ? start + 1 : 0}–${start + visible.length} of ${matches.length} products`
              : "Product inventory"}
          </p>
          <nav aria-label="Product pages" className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              disabled={!ready || current <= 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft /> Previous
            </Button>
            <span className="text-xs tabular-nums">
              {ready ? `${current} / ${pages}` : "—"}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              disabled={!ready || current >= pages}
              onClick={() => setPage(current + 1)}
            >
              Next <ChevronRight />
            </Button>
          </nav>
        </footer>
      </section>
    </div>
  )
}
