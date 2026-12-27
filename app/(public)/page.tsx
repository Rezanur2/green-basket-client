import { Playfair_Display } from "next/font/google"
import { HeroCarousel } from "@/components/shared/hero-carousel"
import { HomeCatalog } from "@/features/home/home-catalog"
import { ShoppingGuide } from "@/features/home/shopping-guide"
import { ShoppingInvitation } from "@/features/home/shopping-invitation"

const sectionFont = Playfair_Display({
  subsets: ["latin"],
  weight: "600",
  style: "normal",
  variable: "--font-serif",
})

export default function Page() {
  return (
    <>
      <HeroCarousel />
      <div className={sectionFont.variable}>
        <HomeCatalog>
          <ShoppingGuide />
        </HomeCatalog>
        <ShoppingInvitation />
      </div>
    </>
  )
}
