import type { ShopProduct } from "@/components/shared/product-card"

export type SuggestedProduct = Omit<ShopProduct, "_id"> & { id: string }

export interface Exchange {
  message: string
  reply: string
  suggestedProducts: SuggestedProduct[]
}

export const messageLimit = 1000

const errors: Record<number, string> = {
  400: "Check your question and try again.",
  401: "Your session has expired. Sign in again to continue.",
  403: "Only customer accounts can use the grocery assistant.",
  429: "The assistant has reached its usage limit. Wait a little before retrying.",
  502: "The assistant couldn’t answer just now. Please try again.",
  503: "The grocery assistant is temporarily unavailable. Please try again later.",
  504: "The assistant took too long to respond. Please try again.",
}

export async function askAssistant(
  message: string,
  exchanges: Exchange[],
  signal: AbortSignal
): Promise<Exchange> {
  // S20 accepts the last ten turns, with no product data in history.
  const history = exchanges.slice(-5).flatMap(({ message, reply }) => [
    { role: "user", content: message },
    { role: "assistant", content: reply.slice(0, messageLimit) },
  ])

  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(20000)])
  const response = await fetch("/api/v1/ai/assistant", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
    signal: requestSignal,
  }).catch(() => {
    throw new Error(
      requestSignal.aborted
        ? errors[504]
        : "Couldn’t connect. Check your internet connection and retry."
    )
  })
  if (!response.ok) throw new Error(errors[response.status] ?? errors[502])

  const body = await response.json().catch(() => null)
  if (requestSignal.aborted) throw new Error(errors[504])
  const data = body?.data
  if (
    !body?.success ||
    typeof data?.reply !== "string" ||
    !data.reply.trim() ||
    !Array.isArray(data.suggestedProducts) ||
    !data.suggestedProducts.every(
      (product: SuggestedProduct) =>
        product?.id &&
        product.name &&
        product.imageUrl &&
        Number.isSafeInteger(product.effectivePriceMinor) &&
        Number.isSafeInteger(product.stock)
    )
  ) {
    throw new Error(errors[502])
  }
  return {
    message,
    reply: data.reply,
    suggestedProducts: data.suggestedProducts,
  }
}
