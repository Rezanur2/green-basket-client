import { BackToTopButton } from "@/components/shared/back-to-top-button"
import { Footer } from "@/components/shared/footer"
import { Navbar } from "@/components/shared/navbar"

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <BackToTopButton />
    </div>
  )
}
