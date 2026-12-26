"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, LayoutGrid, Pause, Play } from "lucide-react"
import { AnimatePresence, motion, useAnimate } from "motion/react"

interface HeroSlide {
  id: string
  tabLabel: string
  headingPrimary: string
  headingAccent: string
  description: string
  ctaLabel: string
  ctaHref: string
  imageSrc: string
  imageAlt: string
}

const AUTOPLAY_MS = 5000
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

const MotionLink = motion.create(Link)
const fadeUp = {
  hidden: { opacity: 0, y: 10, transition: { duration: 0.16 } },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: "easeOut" } },
} as const

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "01",
    tabLabel: "Fresh produce",
    headingPrimary: "Freshness in",
    headingAccent: "Every Basket.",
    description:
      "Fresh fruits and vegetables, everyday essentials, and grocery stores near you — brought right to your door.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    imageSrc: "/images/hero/FreshMarket.png",
    imageAlt: "Fresh market vegetables, leafy greens, and seasonal produce",
  },
  {
    id: "02",
    tabLabel: "Breakfast favorites",
    headingPrimary: "Start your day",
    headingAccent: "Naturally Fresh.",
    description:
      "Fresh bread, farm eggs, and breakfast favorites, packed with care and delivered to your door.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    imageSrc: "/images/hero/KitchenSpread.png",
    imageAlt: "Fresh morning kitchen spread with bread, fruit, and dairy",
  },
  {
    id: "03",
    tabLabel: "Kitchen essentials",
    headingPrimary: "Everyday essentials.",
    headingAccent: "Better Meals.",
    description:
      "Compare clear prices on grains, cooking oils, and spices from grocery stores near you.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    imageSrc: "/images/hero/RusticPantryStaples.png",
    imageAlt: "Rustic pantry staples with grains, olive oil, and herbs",
  },
]

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [firstImageReady, setFirstImageReady] = useState(false)
  const [imageLayer, animateImages] = useAnimate<HTMLDivElement>()
  const startX = useRef<number | null>(null)
  const [isUserPaused, setIsUserPaused] = useState(false)

  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false)
  const [isHeld, setIsHeld] = useState(false)
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false
  )
  const totalSlides = HERO_SLIDES.length
  const currentSlide = HERO_SLIDES[activeIndex]

  const buttonMotion = reduceMotion ? {} : {
    whileHover: { y: -2 },
    whileTap: { scale: 0.98 },
  }

  // Restart every layer together so interrupted fades keep the same brightness.
  useEffect(() => {
    const images = Array.from(imageLayer.current.children)
    const animations = images.map((image, index) =>
      animateImages(image, { opacity: index === activeIndex ? 1 : 0 }, {
        duration: reduceMotion ? 0 : 1,
        ease: [0.37, 0, 0.63, 1],
      })
    )
    return () => animations.forEach((animation) => animation.stop())
  }, [activeIndex, animateImages, imageLayer, reduceMotion])

  useEffect(() => {
    if (isUserPaused || hasKeyboardFocus || isHeld || reduceMotion) return

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides)
    }, AUTOPLAY_MS)

    return () => window.clearTimeout(timer)
  }, [activeIndex, isUserPaused, hasKeyboardFocus, isHeld, reduceMotion, totalSlides])

  return (
    <section
      aria-label="Featured grocery highlights"
      className="relative touch-pan-y touch-pinch-zoom overflow-hidden bg-[#0C5935] select-none"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("a, button")) return
        startX.current = event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
        setIsHeld(true)
      }}
      onPointerUp={(event) => {
        if (!event.isPrimary || startX.current === null) return
        const distance = event.clientX - startX.current
        if (Math.abs(distance) >= 40) {
          const step = distance < 0 ? 1 : -1
          setActiveIndex((index) => (index + step + totalSlides) % totalSlides)
        } else if (event.pointerType === "mouse" && Math.abs(distance) < 6) {
          setIsUserPaused((paused) => !paused)
        }
      }}
      onLostPointerCapture={(event) => {
        if (!event.isPrimary) return
        startX.current = null
        setIsHeld(false)
      }}
      onFocus={(event) => {
        setHasKeyboardFocus(event.target.matches(":focus-visible"))
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false)
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col px-4 pt-[clamp(8rem,19svh,11rem)] pb-5 min-[375px]:px-5 sm:min-h-[clamp(30rem,60svh,40rem)] sm:px-8 sm:pt-12 sm:pb-7 lg:pt-16 lg:min-h-[calc(100svh-69px)] lg:px-12">
        <motion.div
          ref={imageLayer}
          initial={{ scale: 1.05 }}
          animate={{ scale: firstImageReady || reduceMotion ? 1 : 1.05 }}
          transition={{ duration: reduceMotion ? 0 : 1.6, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute -inset-x-0.5 inset-y-0 isolate motion-reduce:transform-none!"
        >
          {HERO_SLIDES.map((slide, index) => (
            <motion.div
              key={slide.id}
              aria-hidden={index !== activeIndex}
              style={{ opacity: index === 0 ? 1 : 0 }}
              initial={false}
              animate={{
                scale: reduceMotion || index === activeIndex ? 1 : 1.01,
              }}
              transition={{
                duration: reduceMotion ? 0 : 1,
                ease: [0.37, 0, 0.63, 1],
              }}
              className="absolute top-0 right-0 aspect-1671/941 h-full max-w-full mix-blend-plus-lighter lg:mask-l-from-75% lg:mask-l-to-100%"
            >
              <Image
                src={slide.imageSrc}
                alt={slide.imageAlt}
                fill
                onLoad={index === 0 ? () => setFirstImageReady(true) : undefined}
                loading={index === 0 ? "eager" : "lazy"}
                sizes="100vw"
                className="object-cover object-[70%_center] sm:object-center"
              />
            </motion.div>
          ))}
        </motion.div>

        <div className="pointer-events-none absolute -inset-x-0.5 inset-y-0 transform-gpu bg-linear-to-t from-[#073D29]/80 via-[#043120]/65 via-68% to-transparent max-sm:to-92% sm:bg-linear-to-r sm:from-[#0C5935]/85 sm:via-[#043120]/78 sm:via-55% sm:to-transparent sm:to-100% lg:via-[#06432C]/72 lg:via-42% lg:to-90%" />

        <div className="absolute -inset-x-0.5 bottom-0 hidden h-48 sm:block bg-linear-to-t from-[#042D1D]/78 to-transparent" />

        <div className="relative my-auto max-sm:text-center sm:w-[58%] lg:max-w-xl">
          <div key={reduceMotion ? "reduced" : "animated"} className="grid">
            {HERO_SLIDES.map((slide, index) => (
              <motion.div
                key={slide.id}
                aria-hidden={index !== activeIndex}
                style={{ visibility: reduceMotion && index !== activeIndex ? "hidden" : "visible" }}
                initial={reduceMotion ? false : "hidden"}
                animate={index === activeIndex ? "visible" : "hidden"}
                variants={{ visible: { transition: { delayChildren: 0.14, staggerChildren: 0.08 } } }}
                className="col-start-1 row-start-1 space-y-3"
              >
                <motion.h1 variants={reduceMotion ? undefined : fadeUp} className="font-sans text-[clamp(2rem,9vw,2.5rem)] font-bold leading-[1.06] tracking-tight text-white sm:text-[clamp(2.5rem,5vw,3.75rem)]">
                  <span className="block">{slide.headingPrimary}</span>
                  <span className="block font-display font-semibold italic text-[#C6EF65]">
                    {slide.headingAccent}
                  </span>
                </motion.h1>

                <motion.p variants={reduceMotion ? undefined : fadeUp} className="max-w-108 max-sm:mx-auto max-sm:max-w-[35ch] max-sm:text-balance text-sm leading-relaxed text-white min-[375px]:text-[15px] sm:text-base">
                  {slide.description}
                </motion.p>
              </motion.div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduceMotion ? 0 : -4, transition: { duration: reduceMotion ? 0 : 0.14 } }}
              transition={{ delay: reduceMotion ? 0 : 0.16, duration: 0.4, ease: "easeOut" }}
              className="grid grid-cols-2 items-center gap-3 pt-5 sm:flex max-sm:mx-auto max-sm:max-w-[24rem]"
            >
              <MotionLink
                {...buttonMotion}
                transition={{ duration: 0.16 }}
                href={currentSlide.ctaHref}
                className="inline-flex h-12 sm:h-11 max-sm:px-2 items-center justify-center gap-2 rounded-full bg-[#C6EF65] px-4 text-sm font-semibold text-[#202820] transition-colors hover:bg-[#DAFF91] hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:px-6"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="hidden h-4 w-4 shrink-0 min-[360px]:block" aria-hidden="true" />
              </MotionLink>

              {/* TODO: Add id="categories" to the upcoming homepage categories section. */}
              <MotionLink
                {...buttonMotion}
                transition={{ duration: 0.16 }}
                href="#categories"
                className="inline-flex h-12 sm:h-11 max-sm:px-2 items-center justify-center gap-2 rounded-full border border-white/70 bg-black/40 max-sm:bg-[#062F21]/55 max-sm:hover:bg-[#062F21]/80 px-4 text-sm font-semibold text-white transition-colors hover:bg-black/75 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:px-5"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span><span className="hidden sm:inline">Explore </span>Categories</span>
              </MotionLink>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative mt-2 flex flex-col-reverse items-center gap-2 sm:mt-8 sm:gap-4 lg:mt-10 sm:border-t sm:border-white/25 sm:pt-4 md:flex-row md:justify-between">
          <ul className="flex w-full justify-between gap-2 max-sm:border-t max-sm:border-white/20 max-sm:pt-4 max-[350px]:text-[11px] text-xs min-[410px]:text-[13px] text-white sm:text-sm md:w-auto md:gap-12">
            <li><strong className="block text-sm sm:text-base">Local</strong>Grocery stores</li>
            <li><strong className="block text-sm sm:text-base">Seasonal</strong>Fresh produce</li>
            <li><strong className="block text-sm sm:text-base">Pay online</strong>Or on delivery</li>
          </ul>
          <div className="flex items-center gap-1 text-white [&_button]:rounded-full [&_button]:hover:bg-white/20 [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-white">
            {!reduceMotion && (
              <button
                type="button"
                aria-label={isUserPaused ? "Play slideshow" : "Pause slideshow"}
                className="grid h-11 w-10 place-items-center"
                onClick={() => setIsUserPaused((paused) => !paused)}
              >
                {isUserPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              </button>
            )}
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${index + 1}: ${slide.tabLabel}`}
                aria-current={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className="grid h-11 w-10 place-items-center"
              >
                <motion.span
                  initial={false}
                  animate={{ scaleY: index === activeIndex ? 2 : 1, opacity: index === activeIndex ? 1 : 0.6 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  className={index === activeIndex ? "h-0.5 w-7 rounded-full bg-[#C6EF65]" : "h-0.5 w-7 rounded-full bg-white"}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
