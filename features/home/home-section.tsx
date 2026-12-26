"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

export function HomeSection({
  id,
  title,
  link,
  className = "",
  children,
}: {
  id: string
  title: string
  link?: { href: string; label: string }
  className?: string
  children: ReactNode
}) {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id={id}
      aria-labelledby={id + "-title"}
      className={`scroll-mt-16 ${className}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "80px" }}
        transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
        className="mx-auto max-w-7xl px-4 py-10 min-[375px]:px-5 sm:px-8 sm:py-14 lg:px-12 motion-reduce:transform-none! motion-reduce:opacity-100!"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2
            id={id + "-title"}
            className="font-display text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl"
          >
            {title}
          </h2>
          {link && (
            <Link
              href={link.href}
              className="group inline-flex items-center gap-2 py-2 text-sm font-semibold text-secondary hover:underline dark:text-primary"
            >
              {link.label}
              <ArrowRight
                aria-hidden="true"
                className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </Link>
          )}
        </div>
        {children}
      </motion.div>
    </section>
  )
}
