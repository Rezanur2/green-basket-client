import { HeroCarousel } from "@/components/shared/hero-carousel"
import { HomeCatalog } from "@/features/home/home-catalog"
import { ShoppingGuide } from "@/features/home/shopping-guide"
import { ShoppingInvitation } from "@/features/home/shopping-invitation"

export default function Page() {
  return (
    <>
      <HeroCarousel />
      <HomeCatalog>
        <ShoppingGuide />
      </HomeCatalog>
      <ShoppingInvitation />
    </>
  )
}
