import type { Metadata } from "next"
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { AssistantProvider } from "@/features/assistant/assistant-context"
import { FloatingAssistant } from "@/features/assistant/floating-assistant"
import { CartDrawer } from "@/features/cart/cart-drawer"
import { CartProvider } from "@/features/cart/cart-context"
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["600", "700"],
  variable: "--font-serif",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: "GreenBasket — Smart Grocery Marketplace",
    template: "%s | GreenBasket",
  },
  description: "Fresh groceries from local stores delivered to your door.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geist.variable, playfair.variable)}
    >
      <body>
        <ThemeProvider>
          <CartProvider>
            <AssistantProvider>
              {children}
              <CartDrawer />
              <FloatingAssistant />
              <Toaster />
            </AssistantProvider>
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
