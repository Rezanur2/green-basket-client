"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system", resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      richColors
      closeButton
      position="top-right"
      duration={2000}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-[#16834A] dark:text-[#C6EF65]" />
        ),
        info: (
          <InfoIcon className="size-4 text-[#202820] dark:text-[#F8FAF5]" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-[#92400E] dark:text-[#FCD34D]" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-[#B91C1C] dark:text-[#FCA5A5]" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-primary" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--success-bg": isDark ? "#0C2E1B" : "#E8F4E7",
          "--success-text": isDark ? "#C6EF65" : "#0C5935",
          "--success-border": "#16834A",
          "--error-bg": isDark ? "#3B1214" : "#FEF2F2",
          "--error-text": isDark ? "#FCA5A5" : "#B91C1C",
          "--error-border": isDark ? "#B91C1C" : "#FCA5A5",
          "--warning-bg": isDark ? "#332408" : "#FFFBEB",
          "--warning-text": isDark ? "#FCD34D" : "#92400E",
          "--warning-border": isDark ? "#D97706" : "#FCD34D",
          "--info-bg": isDark ? "#1E241E" : "#F8FAF5",
          "--info-text": isDark ? "#F8FAF5" : "#202820",
          "--info-border": isDark ? "#3F483F" : "#C5C7C3",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast rounded-xl shadow-lg",
          title: "font-semibold",
          description: "text-xs opacity-90",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
