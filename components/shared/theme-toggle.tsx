"use client"

import { useSyncExternalStore } from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

const emptySubscribe = () => () => {}

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useIsMounted()

  const isDark = mounted && resolvedTheme === "dark"
  const label = mounted
    ? isDark
      ? "Switch to light mode"
      : "Switch to dark mode"
    : "Toggle color theme"

  function handleToggle() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-secondary/15 text-foreground transition-colors hover:border-secondary/30 hover:bg-[#CBE8D2] hover:text-secondary active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-10 dark:border-border dark:hover:border-accent/40 dark:hover:bg-muted dark:hover:text-accent"
    >
      <Moon className="size-4.5 text-secondary dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-4.5 text-accent dark:block" aria-hidden="true" />
    </button>
  )
}
