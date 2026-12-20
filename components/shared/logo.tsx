import { cn } from "cn"

interface LogoProps {
  className?: string
  showText?: boolean
  variant?: "light" | "dark"
}

export function Logo({
  className,
  showText = true,
  variant = "light",
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 sm:gap-2.5", className)}>
      <svg
        className="h-8 w-8 shrink-0"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#16834A" />
        <path
          d="M23.5 19C16 19 12 13.5 12 7C19 7 23.5 12 23.5 19Z"
          fill="#F8FAF5"
        />
        <path
          d="M25 19C25 13 29.5 8.5 35.5 8.5C35.5 14.5 31 19 25 19Z"
          fill="#C6EF65"
        />
        <rect
          x="10"
          y="21"
          width="28"
          height="3.2"
          rx="1.6"
          fill="#E8F4E7"
        />
        <path
          d="M11.5 26H36.5L33.6 36.6C33.1 38.4 31.4 39.6 29.5 39.6H18.5C16.6 39.6 14.9 38.4 14.4 36.6L11.5 26Z"
          fill="#F8FAF5"
        />
        <path
          d="M15.5 28.5L21 37"
          stroke="#16834A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22 28.5L27.5 37"
          stroke="#16834A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M28.5 28.5L33 35.5"
          stroke="#16834A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <span
          className={cn(
            "font-sans text-lg font-bold tracking-tight sm:text-xl",
            variant === "dark" ? "text-[#F8FAF5]" : "text-foreground"
          )}
        >
          <span className={variant === "dark" ? "text-accent" : "text-primary"}>
            Green
          </span>
          Basket
        </span>
      )}
    </span>
  )
}
