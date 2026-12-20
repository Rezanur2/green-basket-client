import { HeroCarousel } from "@/components/shared/hero-carousel"
import { Navbar } from "@/components/shared/navbar"

export default function Page() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <Navbar activePath="/" />
      <main className="flex-1">
        <HeroCarousel />
      </main>
    </div>
  )
}
