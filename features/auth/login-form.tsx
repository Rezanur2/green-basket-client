"use client"

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react"

import { toast } from "sonner"
import { getDashboardHref } from "@/components/shared/Userinfo"
import { Button } from "@/components/ui/button"
import { GoogleIcon } from "./google-icon"
import { authClient } from "@/lib/auth-client"

const linkStyle =
  "rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
const inputStyle =
  "h-11 w-full rounded-md border border-foreground/25 bg-card px-3 text-base transition-colors placeholder:text-muted-foreground focus:border-ring focus:outline-2 focus-visible:outline-ring/30 aria-invalid:border-destructive sm:text-sm"

const subscribeToNothing = () => () => {}
const getServerNextPath = () => null

function getSafeNextPath() {
  const next = new URLSearchParams(window.location.search).get("next")

  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return null
  }

  try {
    const parsed = new URL(next, window.location.origin)

    if (
      parsed.origin !== window.location.origin ||
      parsed.pathname.startsWith("//")
    ) {
      return null
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}

function getRedirectPath(role?: string | null) {
  const safeNext = getSafeNextPath()
  if (safeNext) return safeNext
  return getDashboardHref(role)
}

export function LoginForm() {
  const router = useRouter()
  const { refetch } = authClient.useSession()
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const safeNext = useSyncExternalStore(
    subscribeToNothing,
    getSafeNextPath,
    getServerNextPath,
  )
  const registerHref = safeNext
    ? `/register?next=${encodeURIComponent(safeNext)}`
    : "/register"
  const handledOAuthErrorRef = useRef(false)

  useEffect(() => {
    if (handledOAuthErrorRef.current) return

    const params = new URLSearchParams(window.location.search)
    const hasOAuthError =
      params.get("auth") === "google_error" || Boolean(params.get("error"))

    if (!hasOAuthError) return

    handledOAuthErrorRef.current = true
    toast.error("Google sign-in failed", {
      description: "Google sign-in was cancelled or could not be completed.",
    })

    params.delete("auth")
    params.delete("error")
    const nextQuery = params.toString()
    router.replace(nextQuery ? `/login?${nextQuery}` : "/login", {
      scroll: false,
    })
  }, [router])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")

    const nextErrors: Record<string, string> = {}

    if (!email) {
      nextErrors.email = "Enter your email address."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address."
    }

    if (!password.trim()) {
      nextErrors.password = "Enter your password."
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const { data, error } = await authClient.signIn.email({
        email,
        password,
      })

      if (error) {
        toast.error("Sign in failed", {
          description:
            error.message || "Check your email and password and try again.",
        })
        return
      }

      if (data) {
        await refetch()
        toast.success("Welcome back!", {
          description: "You are signed in to GreenBasket.",
        })
        router.push(getRedirectPath(data.user.role))
        router.refresh()
      }
    } catch {
      toast.error("Connection error", {
        description: "Unable to sign in right now. Please try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      const safeNext = getSafeNextPath()
      const callback = new URL(safeNext || "/", window.location.origin)
      callback.searchParams.set("auth", "google")
      if (!safeNext) {
        callback.searchParams.set("roleRedirect", "1")
      }

      const errorUrl = new URL("/login", window.location.origin)
      errorUrl.searchParams.set("auth", "google_error")
      if (safeNext) errorUrl.searchParams.set("next", safeNext)

      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${callback.pathname}${callback.search}${callback.hash}`,
        errorCallbackURL: `${errorUrl.pathname}${errorUrl.search}`,
      })

      if (error) {
        toast.error("Google sign-in failed", {
          description:
            error.message || "Unable to continue with Google right now.",
        })
      }
    } catch {
      toast.error("Google sign-in failed", {
        description: "Unable to connect to Google sign-in right now.",
      })
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-3 text-sm md:space-y-4"
    >
      <div>
        <label htmlFor="email" className="mb-1.5 block font-medium">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            className={inputStyle + " pl-10"}
            aria-invalid={!!errors.email}
            aria-describedby="email-error"
          />
        </div>
        <p id="email-error" className="mt-1 text-destructive">
          {errors.email}
        </p>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="font-medium">
            Password
          </label>
          <Link
            href="/forgot-password"
            prefetch={false}
            className={linkStyle}
            onClick={(event) => {
              event.preventDefault()
              toast.warning("Password recovery unavailable", {
                description: "Password reset will be enabled soon.",
              })
            }}
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className={inputStyle + " pr-12 pl-10"}
            aria-invalid={!!errors.password}
            aria-describedby="password-error"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute top-0 right-0 grid size-11 place-items-center rounded-md transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p id="password-error" className="mt-1 text-destructive">
          {errors.password}
        </p>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-12! w-full font-semibold hover:bg-secondary! dark:hover:bg-[#DAFF91]! dark:hover:text-[#202820]!"
      >
        {isSubmitting ? "Logging in..." : "Login"} <ArrowRight />
      </Button>

      <div className="flex items-center gap-4 text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-12! w-full bg-card"
        onClick={handleGoogleSignIn}
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <p className="border-t pt-5 text-center text-muted-foreground">
        New to GreenBasket?{" "}
        <Link className={linkStyle} href={registerHref}>
          Register
        </Link>
      </p>
    </form>
  )
}
