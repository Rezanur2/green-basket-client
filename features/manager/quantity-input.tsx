"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { Input } from "@/components/ui/input"

interface QuantityInputProps {
  value: string
  suggestions: number[]
  onChange: (value: string) => void
  onBlur: () => void
  invalid: boolean
  placeholder: string
}

export function QuantityInput({
  value,
  suggestions,
  onChange,
  onBlur,
  invalid,
  placeholder,
}: QuantityInputProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || activeIndex < 0) return
    const option = listRef.current?.children[activeIndex] as
      | HTMLElement
      | undefined
    option?.scrollIntoView({ block: "nearest" })
  }, [open, activeIndex])

  function closeDropdown() {
    setOpen(false)
    setActiveIndex(-1)
  }

  function selectQuantity(quantity: number) {
    onChange(String(quantity))
    closeDropdown()
  }

  return (
    <div className="relative min-w-0">
      <Input
        id="unit-quantity"
        name="unitQuantity"
        role="combobox"
        autoComplete="off"
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        aria-label="Unit quantity"
        aria-expanded={open}
        aria-controls={open ? "quantity-options" : undefined}
        aria-autocomplete="none"
        aria-activedescendant={
          open && activeIndex >= 0
            ? `quantity-option-${activeIndex}`
            : undefined
        }
        aria-invalid={invalid}
        aria-describedby={invalid ? "unit-error" : undefined}
        className="h-10 pr-7"
        onFocus={(event) => {
          event.target.select()
          setOpen(true)
        }}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          onChange(event.target.value)
          setActiveIndex(-1)
          setOpen(true)
        }}
        onBlur={() => {
          closeDropdown()
          onBlur()
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault()
            setOpen(true)
            setActiveIndex((prev) =>
              prev < suggestions.length - 1 ? prev + 1 : 0
            )
          }

          if (event.key === "ArrowUp") {
            event.preventDefault()
            setOpen(true)
            setActiveIndex((prev) =>
              prev > 0 ? prev - 1 : suggestions.length - 1
            )
          }

          if (event.key === "Enter") {
            event.preventDefault()

            if (open && activeIndex >= 0) {
              selectQuantity(suggestions[activeIndex])
            } else {
              closeDropdown()
            }
          }

          if (event.key === "Escape" && open) {
            event.preventDefault()
            event.stopPropagation()
            closeDropdown()
          }
        }}
      />

      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-2 size-4 text-muted-foreground"
      />

      {open && (
        <div
          ref={listRef}
          id="quantity-options"
          role="listbox"
          aria-label="Suggested quantities"
          className="absolute top-full left-0 z-50 mt-1 max-h-52 min-w-full overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {suggestions.map((qty, index) => {
            const selected = Number(value) === qty

            return (
              <div
                key={qty}
                id={`quantity-option-${index}`}
                role="option"
                aria-selected={selected}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectQuantity(qty)}
                className={`flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-md px-2 text-sm hover:bg-accent hover:text-accent-foreground ${
                  activeIndex === index
                    ? "bg-accent text-accent-foreground"
                    : ""
                }`}
              >
                {qty}
                {selected && (
                  <Check className="size-4" aria-hidden="true" />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
