import { Logo } from "@/components/shared/logo"

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh flex-col items-center justify-center bg-background px-4 text-foreground"
    >
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="motion-safe:animate-pulse">
          <Logo />
        </div>
        <div className="h-1.5 w-36 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 rounded-full bg-primary motion-safe:animate-pulse" />
        </div>
        <p className="text-sm text-muted-foreground">
          Preparing fresh groceries...
        </p>
      </div>
      <span className="sr-only">Loading GreenBasket</span>
    </div>
  )
}
