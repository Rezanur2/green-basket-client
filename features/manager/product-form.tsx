"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  ArrowLeft,
  Check,
  ChevronsUpDown,
  LockKeyhole,
  Plus,
  RefreshCw,
  Save,
  Search,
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
import { QuantityInput } from "./quantity-input"

const PRODUCT_UNITS = [
  { label: "Kilogram (kg)", value: "kg" },
  { label: "Gram (g)", value: "g" },
  { label: "Liter (L)", value: "L" },
  { label: "Milliliter (mL)", value: "mL" },
  { label: "Piece (pcs)", value: "pcs" },
  { label: "Dozen", value: "dozen" },
  { label: "Pack", value: "pack" },
  { label: "Bottle", value: "bottle" },
  { label: "Box", value: "box" },
  { label: "Bunch", value: "bunch" },
  { label: "Bag", value: "bag" },
  { label: "Carton", value: "carton" },
  { label: "Jar", value: "jar" },
  { label: "Can", value: "can" },
]

const UNIT_ALIASES: Record<string, string> = {
  ml: "mL",
  gm: "g",
}

const QUANTITY_OPTIONS: Record<string, number[]> = {
  kg: [0.5, 1, 2, 5, 10, 25],
  g: [50, 100, 200, 250, 500, 750],
  L: [0.5, 1, 2, 5],
  mL: [100, 200, 250, 500, 750],
  pcs: [1, 2, 4, 6, 12, 24],
  dozen: [1, 2, 3],
}

const emptyProduct = {
  name: "",
  description: "",
  categoryId: "",
  unit: "1 kg",
  price: "",
  discount: "",
  stock: "",
}

export type ProductFields = typeof emptyProduct

interface CategoryOption {
  id: string
  name: string
}

interface ProductFormProps {
  initialProduct?: ProductFields & {
    imageUrl: string
    additionalImages?: string[]
  }
  initialCategory?: { id: string; name: string; isActive: boolean }
  onSave?: (values: ProductFields, images: string[]) => void | Promise<void>
  onCancel?: () => void
}

function parseUnitParts(unit: string) {
  const trimmed = unit.trim()
  if (!trimmed) {
    return { quantity: "1", unitType: "kg", legacyUnit: "" }
  }
  const match = /^(\d+(?:\.\d+)?)\s+(.+)$/.exec(trimmed)
  if (match) {
    const normalized = UNIT_ALIASES[match[2].toLowerCase()] ?? match[2]
    if (PRODUCT_UNITS.some((u) => u.value === normalized)) {
      return { quantity: match[1], unitType: normalized, legacyUnit: "" }
    }
  }
  return { quantity: "", unitType: "", legacyUnit: trimmed }
}

function validQuantity(value: string) {
  return /^\d+(\.\d+)?$/.test(value.trim()) && Number(value) > 0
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
  const name = values.name.trim()
  const description = values.description.trim()
  const unit = values.unit.trim()

  if (name.length < 2 || name.length > 120) {
    errors.name = "Product name must be between 2 and 120 characters."
  }
  if (!description || description.length > 2000) {
    errors.description = "Description must be between 1 and 2000 characters."
  }
  if (!values.categoryId) errors.categoryId = "Choose a category."
  if (!unit || unit.length > 40) {
    errors.unit = "Enter a positive quantity and choose a unit."
  }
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

export function ProductForm({
  initialProduct,
  initialCategory,
  onSave,
  onCancel,
}: ProductFormProps) {
  const router = useRouter()
  const store = useContext(AssignedStoreContext)
  const reduceMotion = useReducedMotion()
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [categoriesError, setCategoriesError] = useState("")
  const [categoryTick, setCategoryTick] = useState(0)

  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categorySearch, setCategorySearch] = useState("")
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const categoryBoxRef = useRef<HTMLDivElement>(null)
  const categorySearchRef = useRef<HTMLInputElement>(null)

  const initialUnit = parseUnitParts(
    initialProduct?.unit ?? emptyProduct.unit
  )
  const [unitQuantity, setUnitQuantity] = useState(initialUnit.quantity)
  const [unitType, setUnitType] = useState(initialUnit.unitType)
  const [legacyUnit] = useState(initialUnit.legacyUnit)

  const [values, setValues] = useState<ProductFields>(
    initialProduct ?? emptyProduct
  )
  const [images, setImages] = useState<string[]>(
    initialProduct
      ? [initialProduct.imageUrl, ...(initialProduct.additionalImages ?? [])]
      : []
  )
  const [uploadingImage, setUploadingImage] = useState(false)
  const [submitting, setSubmitting] = useState(false)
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

  const categoryOptions = [...categories]
  if (
    initialCategory &&
    !categoryOptions.some((category) => category.id === initialCategory.id)
  ) {
    categoryOptions.push({
      id: initialCategory.id,
      name: initialCategory.isActive
        ? initialCategory.name
        : `${initialCategory.name} (Inactive)`,
    })
  }

  const selectedCategory = categoryOptions.find(
    (category) => category.id === values.categoryId
  )
  const filteredCategories = categoryOptions.filter((category) =>
    category.name.toLowerCase().includes(categorySearch.trim().toLowerCase())
  )
  const selectedUnit = PRODUCT_UNITS.find((unit) => unit.value === unitType)

  useEffect(() => {
    if (!categoryOpen) return

    categorySearchRef.current?.focus()

    function handleClickOutside(event: MouseEvent) {
      if (
        categoryBoxRef.current &&
        !categoryBoxRef.current.contains(event.target as Node)
      ) {
        setCategoryOpen(false)
        setCategorySearch("")
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [categoryOpen])

  function closeCategoryCombobox() {
    setCategoryOpen(false)
    setCategorySearch("")
  }

  function selectCategory(id: string) {
    setValues((prev) => ({ ...prev, categoryId: id }))
    closeCategoryCombobox()
  }
  const errors = validate(values)
  const hasValidUnitInput =
    (legacyUnit && !unitQuantity && !unitType) ||
    (validQuantity(unitQuantity) && Boolean(unitType))
  if (!hasValidUnitInput) {
    errors.unit = "Enter a positive quantity and choose a unit."
  }

  const canSave =
    !submitting &&
    !uploadingImage &&
    images.length > 0 &&
    !!selectedCategory &&
    !Object.keys(errors).length &&
    (!initialProduct || !!onSave)

  const quantitySuggestions =
    QUANTITY_OPTIONS[unitType] ?? [1, 2, 3, 5, 10]

  function updateUnit(nextQty: string, nextType: string) {
    setUnitQuantity(nextQty)
    setUnitType(nextType)
    if (nextQty.trim() && nextType) {
      setValues((prev) => ({ ...prev, unit: `${nextQty.trim()} ${nextType}` }))
    } else if (!nextQty.trim() && !nextType && legacyUnit) {
      setValues((prev) => ({ ...prev, unit: legacyUnit }))
    } else {
      setValues((prev) => ({ ...prev, unit: "" }))
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || images.length === 0) return

    if (onSave) {
      setSubmitting(true)
      try {
        await onSave(values, images)
      } finally {
        setSubmitting(false)
      }
      return
    }

    const productData = {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      unit: values.unit.trim(),
      imageUrl: images[0],
      additionalImages: images.slice(1),
      priceMinor: Math.round(Number(values.price) * 100),
      discountPriceMinor: values.discount
        ? Math.round(Number(values.discount) * 100)
        : null,
      stock: Number(values.stock),
    }

    let navigated = false
    setSubmitting(true)
    try {
      const res = await fetch("/api/v1/manager/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(productData),
      })

      if (res.status === 401) {
        navigated = true
        router.replace("/login")
        return
      }

      const body = (await res.json()) as {
        success?: boolean
        message?: string
      }

      if (res.status === 403) {
        toast.error("Access denied", {
          description:
            body.message ||
            "Only active managers with an active store can add products.",
        })
        return
      }

      if (!res.ok) {
        toast.error("Could not add product", {
          description:
            body.message || "Please check your entries and try again.",
        })
        return
      }

      toast.success("Product added", {
        description: `${productData.name} is now in your store inventory.`,
      })
      navigated = true
      router.replace("/dashboard/manager/store")
    } catch {
      toast.error("Connection error", {
        description: "Unable to save the product right now.",
      })
    } finally {
      if (!navigated) {
        setSubmitting(false)
      }
    }
  }

  function getCategoryPlaceholder() {
    if (loadingCategories) return "Loading categories..."
    if (categoriesError) return "Categories failed to load"
    if (!categoryOptions.length) return "No active categories available"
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
      {!onCancel && (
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
      )}
      <form
        className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(17rem,1fr)]"
        onSubmit={handleSubmit}
      >
        <section className="min-w-0 space-y-5 rounded-xl border bg-card p-5 shadow-xs sm:p-6">
          <h2 className="font-semibold">Product details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Product name", "Enter product name")}
            <div className="min-w-0 space-y-2">
              <span id="assigned-store-label" className="text-sm font-medium leading-none">
                Assigned store
              </span>
              <div
                aria-labelledby="assigned-store-label"
                className="flex h-10 items-center justify-between gap-2 rounded-md border bg-muted/50 px-3 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Store
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <span className="truncate">{store.name}</span>
                </span>
                <LockKeyhole
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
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
            <div ref={categoryBoxRef} className="relative min-w-0 space-y-2">
              <Label htmlFor="category">Category</Label>
              <Button
                id="category"
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={categoryOpen}
                aria-controls="category-listbox"
                disabled={loadingCategories || !categoryOptions.length}
                onClick={() => {
                  if (categoryOpen) {
                    closeCategoryCombobox()
                  } else {
                    setHighlightedIndex(0)
                    setCategoryOpen(true)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && !categoryOpen) {
                    event.preventDefault()
                    setHighlightedIndex(0)
                    setCategoryOpen(true)
                  } else if (event.key === "Escape" && categoryOpen) {
                    event.preventDefault()
                    closeCategoryCombobox()
                  }
                }}
                className="h-10 w-full justify-between px-3 font-normal"
              >
                <span
                  className={
                    selectedCategory
                      ? "truncate text-foreground"
                      : "truncate text-muted-foreground"
                  }
                >
                  {selectedCategory?.name || getCategoryPlaceholder()}
                </span>
                <ChevronsUpDown
                  className="size-4 shrink-0 opacity-50"
                  aria-hidden="true"
                />
              </Button>
              {categoryOpen && (
                <div className="bg-popover text-popover-foreground absolute top-full left-0 z-50 mt-1 w-full rounded-md border p-1.5 shadow-md">
                  <div className="relative">
                    <Search
                      className="text-muted-foreground absolute top-2.5 left-2.5 size-3.5"
                      aria-hidden="true"
                    />
                    <Input
                      ref={categorySearchRef}
                      value={categorySearch}
                      placeholder="Search categories..."
                      aria-label="Search categories"
                      className="h-8 pl-8 text-sm"
                      onChange={(event) => {
                        setCategorySearch(event.target.value)
                        setHighlightedIndex(0)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown") {
                          event.preventDefault()
                          setHighlightedIndex((prev) =>
                            filteredCategories.length
                              ? (prev + 1) % filteredCategories.length
                              : 0
                          )
                        } else if (event.key === "ArrowUp") {
                          event.preventDefault()
                          setHighlightedIndex((prev) =>
                            filteredCategories.length
                              ? (prev - 1 + filteredCategories.length) %
                                filteredCategories.length
                              : 0
                          )
                        } else if (event.key === "Enter") {
                          event.preventDefault()
                          const target = filteredCategories[highlightedIndex]
                          if (target) selectCategory(target.id)
                        } else if (event.key === "Escape") {
                          event.preventDefault()
                          closeCategoryCombobox()
                        }
                      }}
                    />
                  </div>
                  <div
                    id="category-listbox"
                    role="listbox"
                    className="mt-1.5 max-h-52 overflow-y-auto"
                  >
                    {filteredCategories.length === 0 ? (
                      <p className="text-muted-foreground px-2 py-4 text-center text-sm">
                        No categories found
                      </p>
                    ) : (
                      filteredCategories.map((category, index) => {
                        const isSelected = category.id === values.categoryId
                        const isHighlighted = index === highlightedIndex
                        return (
                          <button
                            key={category.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setHighlightedIndex(index)}
                            onClick={() => selectCategory(category.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-sm ${
                              isHighlighted
                                ? "bg-accent text-accent-foreground"
                                : "hover:bg-accent/60"
                            }`}
                          >
                            <span className="truncate">{category.name}</span>
                            {isSelected && (
                              <Check
                                className="size-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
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
                categoryOptions.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Ask an administrator to add or activate a category.
                  </p>
                )}
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="unit-quantity">Quantity &amp; unit</Label>
              <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <QuantityInput
                  value={unitQuantity}
                  suggestions={quantitySuggestions}
                  placeholder={legacyUnit ? "Custom" : "1"}
                  invalid={!!(touched.unit && errors.unit)}
                  onChange={(value) => updateUnit(value, unitType)}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, unit: true }))
                  }
                />
                <Select
                  modal={false}
                  value={unitType || (legacyUnit ? "__legacy__" : "")}
                  onValueChange={(value) => {
                    if (!value || value === "__legacy__") {
                      updateUnit("", "")
                      return
                    }
                    const defaultQty =
                      value === "g" || value === "mL" ? "500" : "1"
                    updateUnit(defaultQty, value)
                  }}
                >
                  <SelectTrigger
                    id="unit-type"
                    aria-label="Unit type"
                    className="h-10! w-full min-w-0"
                  >
                    <SelectValue placeholder="Unit" className="truncate">
                      {selectedUnit?.label || legacyUnit || "Unit"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="end" alignItemWithTrigger={false}>
                    {legacyUnit && (
                      <SelectItem value="__legacy__">{legacyUnit}</SelectItem>
                    )}
                    {PRODUCT_UNITS.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {touched.unit && errors.unit && (
                <p
                  id="unit-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.unit}
                </p>
              )}
            </div>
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
            images={images}
            onChange={setImages}
            onUploadingChange={setUploadingImage}
          />
          <div className="grid grid-cols-2 gap-2">
            {onCancel ? (
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={submitting}
                onClick={onCancel}
              >
                Cancel
              </Button>
            ) : (
              <Link
                href="/dashboard/manager/store"
                className={buttonVariants({
                  variant: "outline",
                  className: "h-11",
                })}
              >
                Cancel
              </Link>
            )}
            <Button type="submit" className="h-11 px-1" disabled={!canSave}>
              {submitting ? (
                initialProduct ? (
                  "Saving..."
                ) : (
                  "Adding..."
                )
              ) : initialProduct ? (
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
