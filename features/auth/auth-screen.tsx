import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, CircleCheck } from "lucide-react"

import { Logo } from "@/components/shared/logo"
import { LoginForm } from "./login-form"
import { RegisterForm } from "./register-form"

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register"

  return (
    <div className={registering
      ? "min-h-svh lg:grid lg:grid-cols-[5fr_7fr]"
      : "min-h-svh lg:grid lg:grid-cols-2"
    }>
      <aside className="relative hidden min-h-56 flex-col justify-between overflow-hidden bg-secondary p-8 text-white md:flex lg:sticky lg:top-0 lg:h-svh lg:p-10 xl:p-12">
        <Image
          src={registering ? "/images/auth/register.jpeg" : "/images/auth/login.jpeg"}
          alt=""
          fill
          loading="lazy"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-[center_68%] lg:object-center"
        />
        <div className="absolute inset-0 bg-linear-to-t from-secondary via-secondary/35 to-transparent lg:via-45%" />
        <div className="relative flex items-center justify-between">
          <Link href="/" className="flex rounded-lg bg-secondary px-3 py-2 max-[360px]:px-2 shadow-sm focus-visible:outline-2 focus-visible:outline-accent">
            <Logo variant="dark" />
          </Link>
          <Link href="/" className="flex shrink-0 items-center gap-1 rounded-md bg-secondary/90 px-2 py-2 text-xs font-medium hover:underline focus-visible:outline-2 lg:hidden">
            <ArrowLeft size={14} /> Back to store
          </Link>
        </div>

        <div className="relative mt-6 max-w-lg">
          <p className="font-display text-2xl leading-tight font-semibold text-balance sm:text-3xl lg:text-[clamp(2.25rem,3.4vw,3.75rem)]">
            {registering ? "One account for your everyday groceries." : "Fresh groceries from your local stores."}
          </p>
          <p className="mt-4 hidden max-w-md leading-relaxed text-white/95 lg:block">
            {registering
              ? "Shop for your family or manage your grocery store with GreenBasket."
              : "Find the ingredients for your next meal and keep track of your orders."}
          </p>
          {registering && (
            <ul className="mt-6 hidden space-y-2 border-t border-white/25 pt-5 text-sm lg:block">
              {["Compare prices at local stores", "Follow your orders", "Manage products and orders as a store manager"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CircleCheck className="size-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <main className="flex min-w-0 flex-col px-4 py-4 min-[375px]:px-6 sm:px-10 md:py-7 lg:min-h-svh lg:px-12">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between border-b pb-3 md:hidden lg:flex lg:max-w-none lg:justify-end lg:border-0 lg:pb-0">
          <Link href="/" className="flex rounded-sm focus-visible:outline-2 focus-visible:outline-ring lg:hidden">
            <Logo />
          </Link>
          <Link href="/" className="flex items-center gap-1 rounded-sm py-2 text-xs font-medium transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring lg:gap-2 lg:py-0 lg:text-sm">
            <ArrowLeft size={16} /> Back to store
          </Link>
        </div>
        <div className="mx-auto mt-8 w-full max-w-lg md:my-auto lg:py-7">
          <h1 className="font-display text-[clamp(1.5rem,7vw,1.875rem)] font-semibold leading-tight max-md:text-center max-md:text-balance sm:text-4xl">
            {registering ? "Create your account" : "Sign in to your account"}
          </h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground max-md:text-center max-md:text-balance">
            {registering ? "Choose your role and enter your details to get started." : "Welcome back. Enter your details to continue."}
          </p>
          {registering ? <RegisterForm /> : <LoginForm />}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground lg:mt-0 lg:text-left">
          &copy; {new Date().getFullYear()} GreenBasket
        </p>
      </main>
    </div>
  )
}
