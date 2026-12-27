"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Leaf,
  LoaderCircle,
  Minus,
  RefreshCw,
  Send,
  X,
} from "lucide-react"

import { stockStatus } from "@/components/shared/product-card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import { messageLimit, type SuggestedProduct } from "./assistant-api"
import { useAssistant } from "./assistant-context"
import { starters } from "./starters"

function ProductLink({ product }: { product: SuggestedProduct }) {
  const status = stockStatus(product.stock)
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex items-center gap-3 rounded-xl border bg-card p-2.5 transition-colors hover:border-primary focus-visible:outline-ring"
    >
      <Image
        unoptimized
        src={product.imageUrl}
        alt=""
        width={64}
        height={64}
        className="size-14 shrink-0 rounded-lg bg-white object-contain p-1 sm:size-16"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold group-hover:underline">
          {product.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {product.storeName} · {product.unit}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3">
          <span className="text-sm font-semibold">
            {formatBdtMinor(product.effectivePriceMinor)}
          </span>
          <span className={`text-xs ${status.color}`}>{status.label}</span>
        </div>
      </div>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
    </Link>
  )
}

interface GroceryAssistantProps {
  starter?: string
  variant?: "page" | "floating"
  onMinimize?: () => void
  onClose?: () => void
}

export function GroceryAssistant({
  starter,
  variant = "page",
  onMinimize,
  onClose,
}: GroceryAssistantProps) {
  const {
    draft,
    setDraft,
    exchanges,
    pending,
    error,
    loading,
    send,
  } = useAssistant()

  const latest = useRef<HTMLDivElement>(null)
  const appliedStarterRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (!starter || starter === appliedStarterRef.current) return
    appliedStarterRef.current = starter
    const starterQuestion = starters.find((item) => item.id === starter)?.question
    if (starterQuestion && !draft && !exchanges.length && !pending) {
      setDraft(starterQuestion)
    }
  }, [starter, draft, exchanges.length, pending, setDraft])

  useEffect(() => {
    latest.current?.scrollIntoView({ block: "nearest" })
  }, [pending, error, exchanges])

  const isFloating = variant === "floating"

  return (
    <section
      aria-labelledby={isFloating ? "floating-assistant-title" : "assistant-title"}
      className={
        isFloating
          ? "flex h-full min-h-0 flex-col overflow-hidden bg-card"
          : "mx-auto flex h-[calc(100dvh-6rem)] min-h-96 max-w-5xl flex-col overflow-hidden rounded-2xl border bg-card shadow-xs sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)]"
      }
    >
      <header
        className={
          isFloating
            ? "flex items-center justify-between gap-2 border-b bg-primary/5 px-4 py-3"
            : "flex items-center gap-3 border-b bg-primary/5 p-4 sm:px-6"
        }
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={
              isFloating
                ? "grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-accent"
                : "grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-accent"
            }
          >
            <Leaf aria-hidden="true" className={isFloating ? "size-4" : "size-5"} />
          </span>
          <div className="min-w-0">
            <h1
              id={isFloating ? "floating-assistant-title" : "assistant-title"}
              className={
                isFloating
                  ? "truncate font-sans text-base font-semibold tracking-tight"
                  : "font-sans text-lg font-semibold tracking-tight sm:text-xl"
              }
            >
              AI Grocery Assistant
            </h1>
            <p
              className={
                isFloating
                  ? "truncate text-xs text-muted-foreground"
                  : "text-xs text-muted-foreground sm:text-sm"
              }
            >
              Plan meals and find groceries from local stores.
            </p>
          </div>
        </div>

        {isFloating && (
          <div className="flex shrink-0 items-center gap-1">
            {onMinimize && (
              <button
                type="button"
                onClick={onMinimize}
                aria-label="Minimize AI assistant"
                title="Minimize"
                className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI assistant"
                title="Close"
                className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-9"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </header>

      <div
        className={
          isFloating
            ? "@container flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-3.5 text-sm leading-relaxed wrap-anywhere sm:p-4"
            : "@container flex flex-1 flex-col overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed wrap-anywhere sm:p-6"
        }
      >
        {!exchanges.length && !pending && (
          <div className="mx-auto my-auto w-full max-w-2xl py-2">
            <h2
              className={
                isFloating
                  ? "font-display text-xl font-semibold tracking-tight"
                  : "font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              }
            >
              What’s on your shopping list?
            </h2>
            <p className="mt-1.5 mb-4 text-muted-foreground">
              Start with a question or tell me your budget, ingredients and
              serving sizes.
            </p>
            <div className="grid gap-2.5 @lg:grid-cols-2">
              {starters.map(({ icon: Icon, question }) => (
                <Button
                  type="button"
                  key={question}
                  variant="outline"
                  className={
                    isFloating
                      ? "h-auto justify-start gap-2.5 rounded-xl border-border p-3 text-left text-xs leading-snug whitespace-normal sm:text-sm"
                      : "h-auto justify-start gap-3 rounded-xl border-border p-3 text-left leading-snug whitespace-normal sm:p-4"
                  }
                  onClick={() => void send(question)}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-primary sm:size-5" />
                  {question}
                </Button>
              ))}
            </div>
          </div>
        )}

        <div role="log" aria-label="Conversation" className="space-y-4 sm:space-y-5">
          {exchanges.map(({ message, reply, suggestedProducts }, index) => (
            <div
              key={index}
              ref={!pending && index === exchanges.length - 1 ? latest : null}
              className="space-y-3"
            >
              <Question text={message} />
              <div className="w-fit max-w-3xl rounded-2xl rounded-tl-sm border bg-muted/50 px-3.5 py-2.5 sm:px-4 sm:py-3">
                <p className="mb-1 text-xs font-semibold text-secondary dark:text-primary">
                  GreenBasket Assistant
                </p>
                <p className="whitespace-pre-wrap">{reply}</p>
              </div>
              {suggestedProducts.length > 0 && (
                <div className="grid gap-2.5 @2xl:grid-cols-2">
                  {suggestedProducts.map((product) => (
                    <ProductLink key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          ))}
          {pending && (
            <div ref={latest} className="space-y-3">
              <Question text={pending} />
              {error ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 p-3"
                >
                  <p>{error}</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void send(pending)}
                  >
                    <RefreshCw />
                    Retry
                  </Button>
                </div>
              ) : (
                <p
                  role="status"
                  className="flex items-center gap-2 text-muted-foreground"
                >
                  <LoaderCircle className="size-4 motion-safe:animate-spin" />
                  Preparing your answer…
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <form
        className="flex items-end gap-2 border-t bg-muted/40 p-3 sm:gap-3 sm:p-4"
        onSubmit={(event) => {
          event.preventDefault()
          void send(draft)
        }}
      >
        <Textarea
          aria-label="Grocery question"
          rows={1}
          value={draft}
          maxLength={messageLimit}
          disabled={loading}
          className="max-h-32 min-h-11 min-w-0 resize-none bg-card py-2.5"
          placeholder="Ask about groceries…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
        />
        <Button
          type="submit"
          aria-label="Send question"
          disabled={loading || !draft.trim()}
          className={isFloating ? "h-11 min-w-11 px-3.5" : "h-11 min-w-11 sm:px-5"}
        >
          {!isFloating && <span className="hidden sm:inline">Send</span>}
          <Send aria-hidden="true" />
        </Button>
      </form>
    </section>
  )
}

function Question({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 whitespace-pre-wrap text-secondary-foreground sm:max-w-[80%] sm:py-3">
      {text}
    </p>
  )
}
