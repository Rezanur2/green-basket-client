"use client"

import { useState, useSyncExternalStore, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, ImageIcon, LockKeyhole, Mail } from "lucide-react"

import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { GoogleIcon } from "./google-icon"
import { authClient } from "@/lib/auth-client"

const roles = [
  {
    value: "CUSTOMER",
    label: "Normal User",
    description: "Shop for groceries and track orders.",
  },
  {
    value: "MANAGER",
    label: "Store Manager",
    description: "Manage products and store orders.",
  },
]

const linkStyle =
  "rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
const inputStyle =
  "h-11 w-full rounded-md border border-foreground/25 bg-card px-3 text-base transition-colors placeholder:text-muted-foreground focus:border-ring focus:outline-2 focus:outline-ring/30 aria-invalid:border-destructive sm:text-sm"
const passwordHint =
  "Use at least 6 characters with an uppercase and a lowercase letter."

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

export function RegisterForm() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const safeNext = useSyncExternalStore(
    subscribeToNothing,
    getSafeNextPath,
    getServerNextPath,
  )
  const loginHref = safeNext
    ? `/login?next=${encodeURIComponent(safeNext)}`
    : "/login"

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get("name") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const photoUrl = String(formData.get("photoUrl") ?? "").trim()
    const role = String(formData.get("role") ?? "")

    const nextErrors: Record<string, string> = {}

    if (!name) {
      nextErrors.name = "Enter your full name."
    }

    if (!email) {
      nextErrors.email = "Enter your email address."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address."
    }

    if (!password.trim()) {
      nextErrors.password = "Enter your password."
    } else if (
      password.length < 6 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password)
    ) {
      nextErrors.password = passwordHint
    }

    if (!photoUrl) {
      nextErrors.photoUrl = "Enter your photo URL."
    } else if (!/^https?:\/\//i.test(photoUrl) || !URL.canParse(photoUrl)) {
      nextErrors.photoUrl =
        "Enter a valid photo URL starting with https:// or http://."
    } else if (["ibb.co", "ibb.co.com"].includes(new URL(photoUrl).hostname)) {
      nextErrors.photoUrl =
        "Copy the Direct link from ImgBB and paste it here instead of the page link."
    }

    if (role !== "CUSTOMER" && role !== "MANAGER") {
      nextErrors.role = "Choose an account role."
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const { data, error } = await authClient.signUp.email({
        name,
        email,
        password,
        image: photoUrl,
        role,
      })

      if (error) {
        toast.error("Registration failed", {
          description:
            error.message || "Please check your details and try again.",
        })
        return
      }

      if (data) {
        const safeNext = getSafeNextPath()
        toast.success("Account created", {
          description: "Please sign in to start shopping with GreenBasket.",
        })
        router.push(
          safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login",
        )
      }
    } catch {
      toast.error("Connection error", {
        description: "Unable to register right now. Please try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleGoogleSignIn() {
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
        <label htmlFor="name" className="mb-1.5 block font-medium">
          Full name
        </label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Your full name"
          required
          className={inputStyle}
          aria-invalid={!!errors.name}
          aria-describedby="name-error"
        />
        <p id="name-error" className="mt-1 text-destructive">
          {errors.name}
        </p>
      </div>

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
        <label htmlFor="password" className="mb-1.5 block font-medium">
          Password
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 6 characters"
            required
            className={inputStyle + " pr-12 pl-10"}
            aria-invalid={!!errors.password}
            aria-describedby="password-help"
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
        <p
          id="password-help"
          className={
            errors.password
              ? "mt-1 text-destructive"
              : "mt-1 text-xs leading-5 text-muted-foreground"
          }
        >
          {errors.password || passwordHint}
        </p>
      </div>

      <div>
        <label htmlFor="photoUrl" className="mb-1.5 block font-medium">
          Photo URL
        </label>
        <div className="relative">
          <ImageIcon className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <input
            id="photoUrl"
            name="photoUrl"
            type="url"
            placeholder="https://example.com/photo.jpg"
            required
            className={inputStyle + " pl-10"}
            aria-invalid={!!errors.photoUrl}
            aria-describedby="photo-error"
          />
        </div>
        <p id="photo-error" className="mt-1 text-destructive">
          {errors.photoUrl}
        </p>
      </div>

      <fieldset aria-describedby="role-error">
        <legend className="mb-2 font-medium">Account role</legend>
        <div className="grid gap-2 min-[375px]:grid-cols-2 md:gap-3">
          {roles.map((role) => (
            <label
              key={role.value}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-foreground/20 bg-card p-2.5 transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary/5 has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring md:gap-3 md:p-3"
            >
              <input
                type="radio"
                name="role"
                value={role.value}
                required
                defaultChecked={role.value === "CUSTOMER"}
                className="size-4 shrink-0 accent-primary"
              />
              <span className="font-semibold">
                {role.label}
                <span className="mt-0.5 block text-xs leading-4 font-normal text-muted-foreground md:leading-5">
                  {role.description}
                </span>
              </span>
            </label>
          ))}
        </div>
        <p id="role-error" className="mt-1 text-destructive">
          {errors.role}
        </p>
      </fieldset>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-12! w-full font-semibold hover:bg-secondary! dark:hover:bg-[#DAFF91]! dark:hover:text-[#202820]!"
      >
        {isSubmitting ? "Registering..." : "Register"} <ArrowRight />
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
        Already have an account?{" "}
        <Link className={linkStyle} href={loginHref}>
          Login
        </Link>
      </p>
    </form>
  )
}
