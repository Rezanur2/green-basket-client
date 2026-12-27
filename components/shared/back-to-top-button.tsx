"use client"

import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useFloatingAssistantVisibility } from "@/features/assistant/floating-assistant"

const SCROLL_THRESHOLD = 360

export function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false)
  const { isPanelVisible } = useFloatingAssistantVisibility()
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    function updateVisibility() {
      setIsVisible(window.scrollY > SCROLL_THRESHOLD)
    }

    updateVisibility()
    window.addEventListener("scroll", updateVisibility, { passive: true })

    return () => {
      window.removeEventListener("scroll", updateVisibility)
    }
  }, [])

  function handleScrollToTop() {
    const reduceMotion =
      prefersReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    })
  }

  return (
    <AnimatePresence>
      {isVisible && !isPanelVisible && (
        <motion.button
          type="button"
          onClick={handleScrollToTop}
          aria-label="Back to top"
          title="Back to top"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.92 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: "easeOut" }}
          className="fixed right-4 bottom-20 z-30 inline-flex size-11 items-center justify-center rounded-full border border-border bg-card/95 text-secondary shadow-md backdrop-blur-xs transition-colors hover:border-primary/40 hover:bg-[#CBE8D2] hover:text-secondary motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:right-6 sm:bottom-22 dark:border-accent/20 dark:bg-card/95 dark:text-accent dark:hover:border-accent/50 dark:hover:bg-muted dark:hover:text-accent"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
