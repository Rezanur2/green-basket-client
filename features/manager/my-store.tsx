"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useContext, useEffect, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AssignedStoreContext } from "@/features/dashboard/dashboard-shell"
import { ProductForm, type ProductFields } from "./product-form"

type StockAvailability = "OUT_OF_STOCK" | "LOW_STOCK" | "AVAILABLE"

interface ManagerProduct {
  id: string
  storeId: string
  categoryId: string
  categoryName: string
  categoryIsActive: boolean
  name: string
  description: string
  unit: string
  imageUrl: string
  additionalImages?: string[]
  priceMinor: number
  discountPriceMinor: number | null
  effectivePriceMinor: number
  stock: number
  availability: StockAvailability
  createdAt: string
  updatedAt: string
}

interface CategoryOption {
  id: string
  name: string
  isActive: boolean
}

interface ProductCounts {
  total: number
  available: number
  lowStock: number
  outOfStock: number
}

interface ProductListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  counts: ProductCounts
  categories: CategoryOption[]
}

const stockFilters: {
  value: "" | StockAvailability
  countKey: keyof ProductCounts
  label: string
  icon: typeof Boxes
}[] = [
  { value: "", countKey: "total", label: "All products", icon: Boxes },
  { value: "AVAILABLE", countKey: "available", label: "Available", icon: CircleCheck },
  { value: "LOW_STOCK", countKey: "lowStock", label: "Low stock", icon: TriangleAlert },
  { value: "OUT_OF_STOCK", countKey: "outOfStock", label: "Out of stock", icon: CircleX },
]

const availabilityLabels: Record<StockAvailability, string> = {
  AVAILABLE: "Available",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
}

const badgeColors: Record<StockAvailability, string> = {
  AVAILABLE: "bg-primary/10 text-secondary dark:text-primary",
  LOW_STOCK:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  OUT_OF_STOCK: "bg-destructive/10 text-destructive",
}

const currency = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})

const PAGE_SIZE = 12

function formatMinorBdtInput(minor: number) {
  return Number((minor / 100).toFixed(2)).toString()
}

function ProductRow({
  product,
  actionsDisabled,
  onEdit,
  onDelete,
}: {
  product: ManagerProduct
  actionsDisabled: boolean
  onEdit: (product: ManagerProduct) => void
  onDelete: (product: ManagerProduct) => void
}) {
  const statusLabel = availabilityLabels[product.availability]

  return (
    <tr className="grid grid-cols-2 items-center gap-3 rounded-xl border border-border/70 p-4 text-sm wrap-anywhere transition-colors lg:table-row lg:border-x-0 lg:border-b-0 lg:hover:bg-muted/35 lg:[&>td]:px-3 lg:[&>td]:py-3.5">
      <td className="col-span-2 lg:pl-5!">
        <div className="flex items-center gap-3">
          <Avatar className="size-11 shrink-0 rounded-lg border border-border/60">
            <AvatarImage
              src={product.imageUrl}
              alt={product.name}
              className="object-cover"
            />
            <AvatarFallback>
              <Package aria-hidden="true" />
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{product.name}</p>
            <p className="text-xs text-muted-foreground">{product.unit}</p>
          </div>
        </div>
      </td>
      <td className="text-muted-foreground">
        <span>{product.categoryName}</span>
        {!product.categoryIsActive && (
          <span className="ml-1.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            Inactive
          </span>
        )}
      </td>
      <td className="font-medium whitespace-nowrap tabular-nums max-lg:text-right">
        <span>{currency.format(product.effectivePriceMinor / 100)}</span>
        {product.discountPriceMinor !== null && (
          <del className="block text-xs text-muted-foreground">
            {currency.format(product.priceMinor / 100)}
          </del>
        )}
      </td>
      <td className="whitespace-nowrap tabular-nums">
        {product.stock} {product.stock === 1 ? "unit" : "units"}
      </td>
      <td className="max-lg:text-right">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${badgeColors[product.availability]}`}
        >
          {statusLabel}
        </span>
      </td>
      <td className="col-span-2 lg:pr-5!">
        <div className="grid grid-cols-2 gap-2 lg:flex lg:justify-end lg:gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 lg:h-8"
            disabled={actionsDisabled}
            onClick={() => onEdit(product)}
          >
            <Pencil className="size-3.5" /> Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive lg:h-8"
            disabled={actionsDisabled}
            onClick={() => onDelete(product)}
          >
            <Trash2 className="size-3.5" /> Delete
          </Button>
        </div>
      </td>
    </tr>
  )
}

const emptyMeta: ProductListMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
  counts: { total: 0, available: 0, lowStock: 0, outOfStock: 0 },
  categories: [],
}

export function MyStore() {
  const store = useContext(AssignedStoreContext)
  if (!store?.isActive) return null

  return <MyStoreInventory key={store.id} storeName={store.name} />
}

function MyStoreInventory({ storeName }: { storeName: string }) {
  const router = useRouter()
  const reduceMotion = useReducedMotion()

  const [products, setProducts] = useState<ManagerProduct[]>([])
  const [meta, setMeta] = useState<ProductListMeta>(emptyMeta)

  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState("")
  const [reloadTick, setReloadTick] = useState(0)

  const [stockState, setStockState] = useState<"" | StockAvailability>("")
  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [page, setPage] = useState(1)

  const [editingProduct, setEditingProduct] = useState<ManagerProduct | null>(
    null
  )
  const [deleteTarget, setDeleteTarget] = useState<ManagerProduct | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === debouncedSearch) return

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed)
      setPage(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  useEffect(() => {
    let ignore = false

    async function loadProducts() {
      setLoading(true)
      setError("")

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      })
      if (debouncedSearch) params.set("search", debouncedSearch)
      if (categoryId) params.set("categoryId", categoryId)
      if (stockState) params.set("stockState", stockState)

      try {
        const res = await fetch(`/api/v1/manager/products?${params.toString()}`, {
          credentials: "include",
        })

        if (res.status === 401) {
          router.replace("/login")
          return
        }

        const body = (await res.json()) as {
          success?: boolean
          message?: string
          data?: ManagerProduct[]
          meta?: ProductListMeta
        }

        if (res.status === 403) {
          if (!ignore) {
            setError(
              body.message ||
                "You do not have permission to view store products."
            )
          }
          return
        }

        if (!res.ok) {
          if (!ignore) {
            setError(body.message || "Failed to load products. Please try again.")
          }
          return
        }

        if (!ignore) {
          const nextProducts = Array.isArray(body.data) ? body.data : []
          setProducts(nextProducts)
          if (body.meta) {
            setMeta(body.meta)
            if (body.meta.page > body.meta.totalPages) {
              setPage(body.meta.totalPages)
            }
          }
          setHasLoaded(true)
        }
      } catch {
        if (!ignore) {
          setError("Unable to reach the server. Please try again.")
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    void loadProducts()
    return () => {
      ignore = true
    }
  }, [page, debouncedSearch, categoryId, stockState, reloadTick, router])

  const categoryOptions = meta.categories
  const selectedCategory = categoryOptions.find((cat) => cat.id === categoryId)
  const hasActiveFilters = Boolean(debouncedSearch || categoryId || stockState)
  const showInitialSkeleton = loading && !hasLoaded
  const start = meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0
  const end = meta.total > 0 ? start + products.length - 1 : 0

  function refreshProducts() {
    setReloadTick((prev) => prev + 1)
  }

  async function handleSaveEdit(
    values: ProductFields,
    nextImages: string[]
  ) {
    if (!editingProduct || nextImages.length === 0) return

    const patchData: Record<string, unknown> = {}
    const nextName = values.name.trim()
    const nextDescription = values.description.trim()
    const nextUnit = values.unit.trim()
    const nextPriceMinor = Math.round(Number(values.price) * 100)
    const nextDiscountMinor = values.discount
      ? Math.round(Number(values.discount) * 100)
      : null
    const nextStock = Number(values.stock)

    if (nextName !== editingProduct.name) patchData.name = nextName
    if (nextDescription !== editingProduct.description) {
      patchData.description = nextDescription
    }
    if (values.categoryId !== editingProduct.categoryId) {
      patchData.categoryId = values.categoryId
    }
    if (nextUnit !== editingProduct.unit) patchData.unit = nextUnit

    const existingImages = [
      editingProduct.imageUrl,
      ...(editingProduct.additionalImages ?? []),
    ]
    const imagesChanged =
      existingImages.length !== nextImages.length ||
      existingImages.some((url, idx) => url !== nextImages[idx])
    if (imagesChanged) {
      patchData.imageUrl = nextImages[0]
      patchData.additionalImages = nextImages.slice(1)
    }

    if (nextPriceMinor !== editingProduct.priceMinor) {
      patchData.priceMinor = nextPriceMinor
    }
    if (nextDiscountMinor !== editingProduct.discountPriceMinor) {
      patchData.discountPriceMinor = nextDiscountMinor
    }
    if (nextStock !== editingProduct.stock) patchData.stock = nextStock

    if (Object.keys(patchData).length === 0) {
      toast.info("No changes to save.")
      setEditingProduct(null)
      return
    }

    try {
      const res = await fetch(`/api/v1/manager/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patchData),
      })

      if (res.status === 401) {
        router.replace("/login")
        return
      }

      const body = (await res.json()) as { message?: string }

      if (!res.ok) {
        toast.error("Could not update product", {
          description:
            body.message || "Please check your entries and try again.",
        })
        return
      }

      toast.success("Product updated", {
        description: `${nextName} has been updated.`,
      })
      setEditingProduct(null)
      refreshProducts()
    } catch {
      toast.error("Connection error", {
        description: "Unable to update the product right now.",
      })
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return

    setDeleting(true)
    try {
      const res = await fetch(`/api/v1/manager/products/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      })

      if (res.status === 401) {
        router.replace("/login")
        return
      }

      const body = (await res.json()) as { message?: string }

      if (!res.ok) {
        toast.error("Could not delete product", {
          description: body.message || "Please try again.",
        })
        return
      }

      toast.success("Product deleted", {
        description: `${deleteTarget.name} has been removed from your store.`,
      })
      setDeleteTarget(null)
      if (products.length === 1 && page > 1) {
        setPage((prev) => prev - 1)
      } else {
        refreshProducts()
      }
    } catch {
      toast.error("Connection error", {
        description: "Unable to delete the product right now.",
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Store
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium wrap-anywhere text-secondary dark:text-primary">
            <Store className="size-4 shrink-0" aria-hidden="true" />
            {storeName}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={loading}
            onClick={refreshProducts}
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
            {stockFilters.map(({ value, countKey, label, icon: Icon }) => {
              const selected = stockState === value
              const countText =
                hasLoaded && !error ? String(meta.counts[countKey]) : "—"
              return (
                <motion.button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  disabled={loading && !hasLoaded}
                  onClick={() => {
                    setStockState(selected && value !== "" ? "" : value)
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
                      {countText}
                    </span>
                    <span className="text-xs font-medium sm:text-sm">
                      {label}
                    </span>
                  </span>
                </motion.button>
              )
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className="absolute top-3 left-3 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search products"
                placeholder="Search products by name..."
                className="h-10 pl-9"
                disabled={!hasLoaded && loading}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Select
                modal={false}
                disabled={!hasLoaded && loading}
                value={categoryId}
                onValueChange={(value) => {
                  setCategoryId(value ?? "")
                  setPage(1)
                }}
              >
                <SelectTrigger
                  aria-label="Filter by category"
                  className="h-10! w-full sm:w-48"
                >
                  <SelectValue>
                    {selectedCategory
                      ? `${selectedCategory.name}${selectedCategory.isActive ? "" : " (Inactive)"}`
                      : "All categories"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" alignItemWithTrigger={false}>
                  <SelectItem value="">All categories</SelectItem>
                  {categoryOptions.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                      {cat.isActive ? "" : " (Inactive)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                modal={false}
                disabled={!hasLoaded && loading}
                value={stockState}
                onValueChange={(value) => {
                  setStockState((value ?? "") as "" | StockAvailability)
                  setPage(1)
                }}
              >
                <SelectTrigger
                  aria-label="Filter by stock status"
                  className="h-10! w-full sm:w-40"
                >
                  <SelectValue>
                    {stockState
                      ? availabilityLabels[stockState]
                      : "All stock"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" alignItemWithTrigger={false}>
                  <SelectItem value="">All stock</SelectItem>
                  <SelectItem value="AVAILABLE">Available</SelectItem>
                  <SelectItem value="LOW_STOCK">Low stock</SelectItem>
                  <SelectItem value="OUT_OF_STOCK">Out of stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {showInitialSkeleton ? (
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
            <p className="font-medium text-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              className="mx-auto mt-3 flex gap-2"
              onClick={refreshProducts}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : products.length ? (
          <div className="overflow-x-auto">
            <table
              aria-label="Products"
              className={`block w-full transition-opacity lg:table ${loading ? "opacity-60" : ""}`}
            >
              <thead className="hidden border-y bg-muted/60 text-left text-xs lg:table-header-group">
                <tr className="[&>th]:p-3">
                  <th className="lg:pl-5!">Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Availability</th>
                  <th className="text-right lg:pr-5!">Actions</th>
                </tr>
              </thead>
              <tbody className="grid grid-cols-1 gap-3 px-4 pb-4 md:grid-cols-2 lg:table-row-group">
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    actionsDisabled={loading || deleting}
                    onEdit={setEditingProduct}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div role="status" className="border-t px-5 py-12 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-secondary dark:text-primary">
              <PackageOpen className="size-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-semibold">
              {hasActiveFilters ? "No matching products" : "No products yet"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Try another search or filter."
                : "Add your first product to start tracking stock."}
            </p>
          </div>
        )}

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-4 py-3.5 text-sm sm:flex-row sm:px-5">
          <p className="text-muted-foreground tabular-nums">
            {hasLoaded && !error
              ? `Showing ${start}–${end} of ${meta.total} products`
              : "Product inventory"}
          </p>
          <nav aria-label="Product pages" className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8.5"
              disabled={loading || meta.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" /> Previous
            </Button>
            <span className="min-w-16 text-center text-xs font-medium text-muted-foreground tabular-nums">
              {hasLoaded && !error
                ? `Page ${meta.page} of ${meta.totalPages}`
                : "—"}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8.5"
              disabled={loading || meta.page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight className="size-4" />
            </Button>
          </nav>
        </footer>
      </section>

      <Dialog
        open={Boolean(editingProduct)}
        onOpenChange={(open) => {
          if (!open) setEditingProduct(null)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update product details, pricing, stock, or image for {storeName}.
            </DialogDescription>
          </DialogHeader>
          {editingProduct && (
            <ProductForm
              key={editingProduct.id}
              initialProduct={{
                name: editingProduct.name,
                description: editingProduct.description,
                categoryId: editingProduct.categoryId,
                unit: editingProduct.unit,
                price: formatMinorBdtInput(editingProduct.priceMinor),
                discount:
                  editingProduct.discountPriceMinor !== null
                    ? formatMinorBdtInput(editingProduct.discountPriceMinor)
                    : "",
                stock: String(editingProduct.stock),
                imageUrl: editingProduct.imageUrl,
                additionalImages: editingProduct.additionalImages ?? [],
              }}
              initialCategory={{
                id: editingProduct.categoryId,
                name: editingProduct.categoryName,
                isActive: editingProduct.categoryIsActive,
              }}
              onSave={handleSaveEdit}
              onCancel={() => setEditingProduct(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.name ?? "product"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This hides the product from your store inventory and public shop
              while preserving historical order records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? "Deleting..." : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
