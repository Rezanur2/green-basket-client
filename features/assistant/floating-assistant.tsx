"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bot, LogIn, X } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { buttonVariants } from "@/components/ui/button"
import { useCart } from "@/features/cart/cart-context"
import { authClient } from "@/lib/auth-client"
import { useAssistant } from "./assistant-context"
import { GroceryAssistant } from "./grocery-assistant"

const ALLOWED_EXACT_ROUTES = new Set([
  "/",
  "/shop",
  "/cart",
  "/dashboard/customer",
  "/dashboard/customer/orders",
  "/dashboard/customer/profile",
  "/dashboard/customer/cart",
])

function isAssistantAllowedRoute(pathname: string) {
  if (ALLOWED_EXACT_ROUTES.has(pathname)) {
    return true
  }
  return (
    pathname.startsWith("/products/") ||
    pathname.startsWith("/dashboard/customer/orders/")
  )
}

function getSafeReturnPath(pathname: string) {
  if (
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.startsWith("/\\")
  ) {
    return "/"
  }
  if (typeof window === "undefined") {
    return pathname
  }
  const candidate = `${pathname}${window.location.search}`
  try {
    const parsed = new URL(candidate, window.location.origin)
    if (
      parsed.origin !== window.location.origin ||
      parsed.pathname.startsWith("//")
    ) {
      return "/"
    }
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return "/"
  }
}

export function useFloatingAssistantVisibility() {
  const pathname = usePathname()
  const { data: session, isPending } = authClient.useSession()
  const { isDrawerOpen } = useCart()
  const { isOpen } = useAssistant()
  const user = session?.user
  const isCustomer = user?.role === "CUSTOMER"
  const isVisible =
    !isPending &&
    !isDrawerOpen &&
    (!user || isCustomer) &&
    isAssistantAllowedRoute(pathname)

  return { isCustomer, isVisible, isPanelVisible: isVisible && isOpen }
}

export function FloatingAssistant() {
  const pathname = usePathname()
  const { isCustomer, isVisible, isPanelVisible } = useFloatingAssistantVisibility()
  const { isOpen, setIsOpen } = useAssistant()
  const prefersReducedMotion = useReducedMotion()
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isPanelVisible) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        setIsOpen(false)
        launcherRef.current?.focus()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [isPanelVisible, setIsOpen])

  useEffect(() => {
    if (isPanelVisible) {
      panelRef.current?.focus()
    }
  }, [isPanelVisible])

  if (!isVisible) {
    return null
  }

  const loginHref = `/login?next=${encodeURIComponent(getSafeReturnPath(pathname))}`

  function handleClose() {
    setIsOpen(false)
    launcherRef.current?.focus()
  }

  return (
    <>
      <AnimatePresence>
        {isPanelVisible && (
          <motion.div
            ref={panelRef}
            id="floating-assistant-panel"
            role="dialog"
            aria-label="AI Grocery Assistant"
            tabIndex={-1}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 16, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.18,
              ease: "easeOut",
            }}
            className={`fixed right-2.5 bottom-18 left-2.5 z-40 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl focus:outline-none sm:right-6 sm:bottom-22 sm:left-auto sm:w-97.5 sm:max-w-[calc(100vw-3rem)] ${
              isCustomer
                ? "h-[min(32rem,calc(100dvh-5.75rem))] sm:h-[min(34rem,calc(100dvh-7rem))]"
                : "max-h-[min(32rem,calc(100dvh-5.75rem))] sm:max-h-[min(34rem,calc(100dvh-7rem))]"
            }`}
          >
            {isCustomer ? (
              <GroceryAssistant
                variant="floating"
                onMinimize={handleClose}
                onClose={handleClose}
              />
            ) : (
              <div className="flex flex-col">
                <header className="flex items-center justify-between gap-2 border-b bg-primary/5 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-accent">
                      <Bot className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-sans text-base font-semibold tracking-tight">
                        AI Grocery Assistant
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Smart meal &amp; shopping help
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close AI assistant"
                    title="Close"
                    className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </header>

                <div className="space-y-4 p-4 text-sm">
                  <p className="leading-relaxed text-muted-foreground">
                    Sign in as a customer to ask about meals, weekly grocery
                    lists, units, and live catalog recommendations.
                  </p>
                  <Link
                    href={loginHref}
                    onClick={() => setIsOpen(false)}
                    className={buttonVariants({
                      className: "h-10 w-full gap-2",
                    })}
                  >
                    <LogIn className="size-4" aria-hidden="true" />
                    Sign in to Chat
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={
          isOpen ? "Close AI Grocery Assistant" : "Open AI Grocery Assistant"
        }
        aria-expanded={isOpen}
        aria-controls="floating-assistant-panel"
        title="AI Grocery Assistant"
        className="fixed right-4 bottom-4 z-30 inline-flex size-12 items-center justify-center rounded-full border border-secondary/20 bg-secondary text-accent shadow-lg transition-colors hover:bg-primary hover:text-primary-foreground motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:right-6 sm:bottom-6 sm:size-13 dark:border-accent/25 dark:bg-primary dark:text-primary-foreground dark:hover:bg-[#DAFF91]"
      >
        {isOpen ? (
          <X className="size-5 sm:size-6" aria-hidden="true" />
        ) : (
          <Bot className="size-5 sm:size-6" aria-hidden="true" />
        )}
      </button>
    </>
  )
}
