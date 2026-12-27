import { Leaf, ShieldCheck, Tag, Truck } from "lucide-react"
import { HomeReveal } from "./home-reveal"
import { HomeSection } from "./home-section"

const benefits = [
  {
    icon: Leaf,
    title: "Fresh and Quality Products",
    text: "Choose fresh produce and everyday essentials from local stores.",
  },
  {
    icon: Tag,
    title: "Affordable Prices",
    text: "Compare unit prices and see your savings before you add an item.",
  },
  {
    icon: Truck,
    title: "Fast Home Delivery",
    text: "Get groceries delivered to your door and track each order as it arrives.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Payment System",
    text: "Pay securely by card through Stripe or choose cash on delivery.",
  },
]

const steps = [
  {
    title: "Browse local stores",
    text: "Search for groceries or start with a category.",
  },
  {
    title: "Fill your basket",
    text: "Add items and adjust quantities in your cart.",
  },
  {
    title: "Choose how to pay",
    text: "Enter your delivery address, select a payment method and place your order.",
  },
]

export function ShoppingGuide() {
  return (
    <>
      <HomeSection
        id="why-greenbasket"
        title="Why Choose GreenBasket?"
        className="bg-muted"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, text }, index) => (
            <HomeReveal
              key={title}
              index={index}
              className="flex flex-col *:flex-1"
            >
              <div className="rounded-xl border bg-card p-5">
                <div className="mb-4 grid size-10 place-items-center rounded-lg bg-primary/10 text-secondary dark:text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </div>
            </HomeReveal>
          ))}
        </div>
      </HomeSection>
      <HomeSection
        id="how-it-works"
        title="How It Works"
        link={{ href: "/shop", label: "Start shopping" }}
      >
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(({ title, text }, index) => (
            <li key={title}>
              <HomeReveal index={index} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-accent">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {text}
                  </p>
                </div>
              </HomeReveal>
            </li>
          ))}
        </ol>
      </HomeSection>
    </>
  )
}
