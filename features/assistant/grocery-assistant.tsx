"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  ArrowRightLeft,
  CookingPot,
  Leaf,
  ListChecks,
  LoaderCircle,
  RefreshCw,
  Scale,
  Send,
} from "lucide-react"

import { stockStatus } from "@/components/shared/product-card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { formatBdtMinor } from "@/features/orders/order-formatters"
import {
  askAssistant,
  messageLimit,
  type Exchange,
  type SuggestedProduct,
} from "./assistant-api"

const starters = [
  {
    icon: ListChecks,
    question: "What should I buy for a week of meals for two?",
  },
  { icon: CookingPot, question: "What can I cook with rice and eggs tonight?" },
  {
    icon: ArrowRightLeft,
    question: "What can I use if spinach is out of stock?",
  },
  { icon: Scale, question: "How much rice do I need for four people?" },
]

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

export function GroceryAssistant() {
  const [draft, setDraft] = useState("")
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [pending, setPending] = useState("")
  const [error, setError] = useState("")
  const request = useRef<AbortController | null>(null)
  const latest = useRef<HTMLDivElement>(null)
  const loading = Boolean(pending && !error)

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    latest.current?.scrollIntoView({ block: "nearest" })
  }, [pending, error, exchanges])

  async function send(question: string) {
    const message = question.trim()
    if (!message || request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(message)
    if (question !== pending) setDraft("")
    setError("")
    try {
      const exchange = await askAssistant(message, exchanges, controller.signal)
      if (controller.signal.aborted) return
      setExchanges((previous) => [...previous, exchange])
      setPending("")
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to get an answer. Please retry."
        )
      }
    } finally {
      request.current = null
    }
  }

  return (
    <section
      aria-labelledby="assistant-title"
      className="mx-auto flex h-[calc(100dvh-6rem)] min-h-96 max-w-5xl flex-col overflow-hidden rounded-2xl border bg-card shadow-xs sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)]"
    >
      <header className="flex items-center gap-3 border-b bg-primary/5 p-4 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-accent">
          <Leaf aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h1
            id="assistant-title"
            className="font-sans text-lg font-semibold tracking-tight sm:text-xl"
          >
            AI Grocery Assistant
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Plan meals and find groceries from local stores.
          </p>
        </div>
      </header>

      <div className="@container flex flex-1 flex-col overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed wrap-anywhere sm:p-6">
        {!exchanges.length && !pending && (
          <div className="mx-auto my-auto w-full max-w-2xl py-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              What’s on your shopping list?
            </h2>
            <p className="mt-2 mb-5 text-muted-foreground">
              Start with a question or tell me your budget, ingredients and
              serving sizes.
            </p>
            <div className="grid gap-3 @lg:grid-cols-2">
              {starters.map(({ icon: Icon, question }) => (
                <Button
                  type="button"
                  key={question}
                  variant="outline"
                  className="h-auto justify-start gap-3 rounded-xl border-border p-3 text-left leading-snug whitespace-normal sm:p-4"
                  onClick={() => void send(question)}
                >
                  <Icon aria-hidden="true" className="size-5 text-primary" />
                  {question}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div role="log" aria-label="Conversation" className="space-y-5">
          {exchanges.map(({ message, reply, suggestedProducts }, index) => (
            <div
              key={index}
              ref={!pending && index === exchanges.length - 1 ? latest : null}
              className="space-y-3"
            >
              <Question text={message} />
              <div className="w-fit max-w-3xl rounded-2xl rounded-tl-sm border bg-muted/50 px-4 py-3">
                <p className="mb-1 text-xs font-semibold text-secondary dark:text-primary">
                  GreenBasket Assistant
                </p>
                <p className="whitespace-pre-wrap">{reply}</p>
              </div>
              {suggestedProducts.length > 0 && (
                <div className="grid gap-3 @2xl:grid-cols-2">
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
          className="h-11 min-w-11 sm:px-5"
        >
          <span className="hidden sm:inline">Send</span>
          <Send aria-hidden="true" />
        </Button>
      </form>
    </section>
  )
}

function Question({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-secondary px-4 py-3 whitespace-pre-wrap text-secondary-foreground sm:max-w-[80%]">
      {text}
    </p>
  )
}
