"use client"

import Link from "next/link"
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { starters } from "@/features/assistant/starters"
import { authClient } from "@/lib/auth-client"
import { HomeReveal } from "./home-reveal"

const assistantPath = "/dashboard/customer/assistant"

export function ShoppingInvitation() {
  const { data: session, isPending } = authClient.useSession()
  const showAssistant =
    !isPending && (!session?.user || session.user.role === "CUSTOMER")

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 min-[375px]:px-5 sm:space-y-14 sm:px-8 sm:py-14 lg:px-12">
      {showAssistant && (
        <HomeReveal>
          <section
            aria-labelledby="shopping-assistant"
            className="grid items-center gap-6 rounded-2xl border bg-card p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10"
          >
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary uppercase dark:text-primary">
                <Sparkles className="size-4" aria-hidden="true" /> AI Grocery
                Assistant
              </p>
              <h2
                id="shopping-assistant"
                className="mt-4 max-w-md font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl"
              >
                Plan a week of meals and fill your basket
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                Tell GreenBasket your budget and how many people you’re cooking
                for. Get meal ideas and ingredients from local stores.
              </p>
              <Link
                href={assistantPath}
                className={buttonVariants({
                  size: "lg",
                  className:
                    "mt-6 h-11 gap-2 px-5 motion-safe:transition-[color,background-color,border-color,transform,translate] motion-safe:hover:-translate-y-0.5",
                })}
              >
                {session?.user
                  ? "Try the assistant"
                  : "Sign in to try the assistant"}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <div className="rounded-xl bg-muted/70 p-4 sm:p-5">
              <p className="mb-3 text-sm font-semibold">Start with a question</p>
              <div className="space-y-2">
                {starters.slice(0, 3).map(({ id, question, icon: Icon }) => (
                  <Link
                    key={id}
                    href={assistantPath + "?starter=" + id}
                    className="group flex items-center gap-3 rounded-lg border bg-card p-3 text-sm leading-snug transition-colors hover:border-primary focus-visible:outline-ring"
                  >
                    <Icon
                      className="size-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {question}
                    <ArrowUpRight
                      className="ml-auto size-4 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </HomeReveal>
      )}

      <HomeReveal>
        <section
          aria-labelledby="start-shopping"
          className="rounded-2xl bg-secondary px-5 py-10 text-center text-white sm:py-14"
        >
          <h2
            id="start-shopping"
            className="mx-auto max-w-2xl font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl"
          >
            Ready to fill your table with better groceries?
          </h2>
          <p className="mt-3 text-sm text-balance text-white/85 sm:text-base">
            Shop fresh groceries from local stores and have them delivered to your
            door.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/shop"
              className={buttonVariants({
                size: "lg",
                className:
                  "h-11 bg-accent px-6 text-[#16351F] hover:bg-[#DAFF91] motion-safe:transition-[color,background-color,border-color,transform,translate] motion-safe:hover:-translate-y-0.5",
              })}
            >
              Start Shopping
            </Link>
            <Link
              href="/shop?offers=true"
              className={buttonVariants({
                size: "lg",
                className:
                  "h-11 border-white/60 bg-transparent px-6 text-white hover:bg-white/10 motion-safe:transition-[color,background-color,border-color,transform,translate] motion-safe:hover:-translate-y-0.5",
              })}
            >
              See Special Offers
            </Link>
          </div>
        </section>
      </HomeReveal>
    </div>
  )
}
