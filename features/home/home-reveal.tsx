"use client"

import type { ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"

export function HomeReveal({
  children,
  index = 0,
  className = "",
}: {
  children: ReactNode
  index?: number
  className?: string
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: reduceMotion ? 0 : 0.45,
        delay: reduceMotion ? 0 : (index % 4) * 0.08,
        ease: "easeOut",
      }}
      className={`min-w-0 motion-reduce:transform-none! motion-reduce:opacity-100! ${className}`}
    >
      {children}
    </motion.div>
  )
}
