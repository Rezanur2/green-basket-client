import Link from "next/link"

import { Logo } from "@/components/shared/logo"

const SHOP_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "All Products" },
  { href: "/#categories", label: "Categories" },
  { href: "/#special-offers", label: "Special Offers" },
]

const EXPLORE_LINKS = [
  { href: "/#featured-products", label: "Featured Products" },
  { href: "/#featured-stores", label: "Local Stores" },
  { href: "/#why-greenbasket", label: "Why GreenBasket" },
  { href: "/#how-it-works", label: "How It Works" },
]

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-secondary-foreground/10 bg-secondary text-secondary-foreground dark:border-border dark:bg-card">
      <div className="mx-auto max-w-7xl px-4 py-8 min-[375px]:px-5 sm:px-8 sm:py-10 lg:px-12">
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 border-b border-secondary-foreground/20 pb-7 md:grid-cols-[2fr_1fr_1.25fr_1fr] md:gap-x-6 md:pb-9 lg:gap-x-10">
          <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
            <Link
              href="/"
              className="w-fit rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Logo variant="dark" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-secondary-foreground/80">
              Fresh groceries from local stores, delivered straight to your door.
            </p>
          </div>

          {[
            { title: "Shop", links: SHOP_LINKS },
            { title: "Explore", links: EXPLORE_LINKS },
          ].map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-accent">
                {title}
              </h2>
              <ul>
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-block rounded-sm py-2 text-sm text-secondary-foreground/90 underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
            <h2 className="text-sm font-semibold tracking-wide text-accent">
              Connect
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://www.linkedin.com/in/md-rezanur-rahman/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn (opens in a new tab)"
                className="grid size-11 place-items-center rounded-full border border-secondary-foreground/25 text-secondary-foreground transition-colors hover:bg-secondary-foreground/15 active:bg-secondary-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-foreground"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05a3.75 3.75 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46zM5.33 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zm1.78 13.02H3.55V9h3.56zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z" />
                </svg>
              </a>
              <a
                href="https://x.com/rezanurrahman02"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (opens in a new tab)"
                className="grid size-11 place-items-center rounded-full border border-secondary-foreground/25 text-secondary-foreground transition-colors hover:bg-secondary-foreground/15 active:bg-secondary-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-foreground"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 pt-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-secondary-foreground/75">
            &copy; {currentYear} GreenBasket. All rights reserved.
          </p>
          <p className="text-xs text-secondary-foreground/75">
            Fresh groceries. Fast Delivery. Better living.
          </p>
        </div>
      </div>
    </footer>
  )
}
