import { HeroCarousel } from "@/components/shared/hero-carousel"
import { HomeCatalog } from "@/features/home/home-catalog"
import { ShoppingGuide } from "@/features/home/shopping-guide"

export default function Page() {
  return (
    <>
      <HeroCarousel />
      <HomeCatalog />
      <ShoppingGuide />
    </>
  )
}
