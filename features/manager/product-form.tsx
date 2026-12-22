"use client"

import Link from "next/link"
import { useContext, useEffect, useState } from "react"
import {
  ArrowLeft,
  LockKeyhole,
  Plus,
  RefreshCw,
  Save,
  Store,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { AssignedStoreContext } from "@/features/dashboard/dashboard-shell"
import { ProductImageUpload } from "./product-image-upload"

const emptyProduct = {
  name: "",
  description: "",
  categoryId: "",
  unit: "",
  price: "",
  discount: "",
  stock: "",
}

type ProductFields = typeof emptyProduct

interface CategoryOption {
  id: string
  name: string
}

interface ProductFormProps {
  initialProduct?: ProductFields & { imageUrl: string }
  onSave?: (values: ProductFields, imageUrl: string) => void
}

function validPrice(value: string) {
  return (
    /^\d+(\.\d{1,2})?$/.test(value) &&
    Number(value) > 0 &&
    Number.isSafeInteger(Math.round(Number(value) * 100))
  )
}

function validate(values: ProductFields) {
  const errors: Partial<Record<keyof ProductFields, string>> = {}
  if (!values.name.trim()) errors.name = "Enter a product name."
  if (!values.description.trim()) errors.description = "Describe the product."
  if (!values.categoryId) errors.categoryId = "Choose a category."
  if (!values.unit.trim()) errors.unit = "Enter the quantity per unit."
  if (!validPrice(values.price))
    errors.price = "Enter a positive price with up to two decimal places."
  if (
    values.discount &&
    (!validPrice(values.discount) ||
      Number(values.discount) >= Number(values.price))
  ) {
    errors.discount =
      "Enter a positive amount below the regular price, with up to two decimal places."
  }
  if (
    !/^\d+$/.test(values.stock) ||
    !Number.isSafeInteger(Number(values.stock))
  ) {
    errors.stock = "Enter a whole number of zero or more."
  }
  return errors
}

export function ProductForm({ initialProduct, onSave }: ProductFormProps) {
  const store = useContext(AssignedStoreContext)
  const reduceMotion = useReducedMotion()
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [categoriesError, setCategoriesError] = useState("")
  const [categoryTick, setCategoryTick] = useState(0)

  const [values, setValues] = useState<ProductFields>(
    initialProduct ?? emptyProduct
  )
  const [imageUrl, setImageUrl] = useState<string | null>(
    initialProduct?.imageUrl ?? null
  )
  const [uploadingImage, setUploadingImage] = useState(false)
  const [touched, setTouched] = useState<
    Partial<Record<keyof ProductFields, boolean>>
  >({})

  useEffect(() => {
    let ignore = false

    async function loadCategories() {
      setLoadingCategories(true)
      setCategoriesError("")

      try {
        const res = await fetch("/api/v1/categories", {
          credentials: "include",
        })

        if (!res.ok) {
          if (!ignore) {
            setCategoriesError("Could not load categories.")
          }
          return
        }

        const body = (await res.json()) as {
          data?: CategoryOption[]
        }

        if (!ignore) {
          setCategories(Array.isArray(body.data) ? body.data : [])
        }
      } catch {
        if (!ignore) {
          setCategoriesError("Unable to reach server for categories.")
        }
      } finally {
        if (!ignore) {
          setLoadingCategories(false)
        }
      }
    }

    void loadCategories()
    return () => {
      ignore = true
    }
  }, [categoryTick])

  const selectedCategory = categories.find(
    (category) => category.id === values.categoryId
  )
  const errors = validate(values)
  const canSave =
    !!onSave &&
    !uploadingImage &&
    !!imageUrl &&
    !!selectedCategory &&
    !Object.keys(errors).length

  function getCategoryPlaceholder() {
    if (loadingCategories) return "Loading categories..."
    if (categoriesError) return "Categories failed to load"
    if (!categories.length) return "No active categories available"
    return "Choose category"
  }

  if (!store?.isActive) return null

  function field(
    name: keyof ProductFields,
    label: string,
    placeholder: string,
    inputMode: "text" | "decimal" | "numeric" = "text"
  ) {
    const error = touched[name] && errors[name]
    const props = {
      id: name,
      name,
      placeholder,
      required: name !== "discount",
      value: values[name],
      "aria-invalid": !!error,
      "aria-describedby": error ? name + "-error" : undefined,
      onBlur: () => setTouched((prev) => ({ ...prev, [name]: true })),
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
      ) => setValues({ ...values, [name]: event.target.value }),
    }
    return (
      <div className="min-w-0 space-y-2">
        <Label htmlFor={name}>{label}</Label>
        {name === "description" ? (
          <Textarea {...props} className="min-h-28 resize-y" />
        ) : (
          <Input {...props} inputMode={inputMode} className="h-10" />
        )}
        {error && (
          <p
            id={name + "-error"}
            role="alert"
            className="text-xs text-destructive"
          >
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <header>
        <Link
          href="/dashboard/manager/store"
          className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to My Store
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {initialProduct ? "Edit Product" : "Add Product"}
        </h1>
      </header>
      <form
        className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(17rem,1fr)]"
        onSubmit={(event) => {
          event.preventDefault()
          if (canSave && imageUrl) onSave?.(values, imageUrl)
        }}
      >
        <section className="min-w-0 space-y-5 rounded-xl border bg-card p-5 shadow-xs sm:p-6">
          <h2 className="font-semibold">Product details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Product name", "Enter product name")}
            <div className="min-w-0 space-y-2">
              <Label htmlFor="store">Assigned store</Label>
              <div className="relative">
                <Store
                  aria-hidden="true"
                  className="absolute top-3 left-3 size-4 text-muted-foreground"
                />
                <Input
                  id="store"
                  value={store.name}
                  readOnly
                  className="h-10 bg-muted/50 px-9"
                />
                <LockKeyhole
                  aria-hidden="true"
                  className="absolute top-3 right-3 size-4 text-muted-foreground"
                />
              </div>
            </div>
          </div>
          {field(
            "description",
            "Description",
            "Describe the product and what’s included"
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                required
                modal={false}
                disabled={loadingCategories || !categories.length}
                value={values.categoryId || null}
                onValueChange={(value) =>
                  setValues({ ...values, categoryId: value ?? "" })
                }
              >
                <SelectTrigger id="category" className="h-10! w-full">
                  <SelectValue placeholder={getCategoryPlaceholder()}>
                    {selectedCategory?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {categoriesError && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 text-xs text-destructive"
                >
                  <span>{categoriesError}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCategoryTick((n) => n + 1)}
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <RefreshCw className="size-3" aria-hidden="true" />
                    Retry
                  </Button>
                </div>
              )}
              {!loadingCategories &&
                !categoriesError &&
                categories.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Ask an administrator to add or activate a category.
                  </p>
                )}
            </div>
            {field("unit", "Unit", "e.g. 1 kg, 500 ml or 1 pack")}
          </div>
          <div className="space-y-4 border-t pt-5">
            <h2 className="font-semibold">Pricing and stock</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("price", "Regular price (BDT)", "0.00", "decimal")}
              {field(
                "discount",
                "Discounted price (BDT, optional)",
                "0.00",
                "decimal"
              )}
              {field("stock", "Stock quantity", "0", "numeric")}
            </div>
          </div>
        </section>
        <div className="min-w-0 space-y-4">
          <ProductImageUpload
            initialUrl={initialProduct?.imageUrl}
            onChange={setImageUrl}
            onUploadingChange={setUploadingImage}
          />
          {!onSave && (
            <p className="text-sm leading-5 text-muted-foreground">
              Selected images upload to ImgBB right away, and you can check your
              entries. Saving products is unavailable until product creation is
              connected.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/dashboard/manager/store"
              className={buttonVariants({
                variant: "outline",
                className: "h-11",
              })}
            >
              Cancel
            </Link>
            <Button type="submit" className="h-11 px-1" disabled={!canSave}>
              {initialProduct ? (
                <>
                  <Save /> Save changes
                </>
              ) : (
                <>
                  <Plus /> Add Product
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </motion.div>
  )
}
