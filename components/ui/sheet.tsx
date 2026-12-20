"use client"

import { Dialog } from "@base-ui/react/dialog"
import { cn } from "cn"
import { X } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

const Sheet = Dialog.Root
const SheetTrigger = Dialog.Trigger
const SheetClose = Dialog.Close

function SheetContent({
  className,
  children,
  ...props
}: Dialog.Popup.Props) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <Dialog.Popup
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-[85vw] max-w-xs flex-col border-l border-border bg-background p-5 shadow-xl transition-transform duration-200 ease-out data-ending-style:translate-x-full data-starting-style:translate-x-full",
          className
        )}
        {...props}
      >
        {children}
        <Dialog.Close
          aria-label="Close menu"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "absolute top-4 right-4 h-9 w-9 text-foreground hover:bg-muted active:bg-border focus-visible:ring-ring!"
          )}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  )
}

function SheetHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 border-b border-border pb-4", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: Dialog.Title.Props) {
  return (
    <Dialog.Title
      className={cn("font-sans text-lg font-bold text-foreground", className)}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetTitle }
