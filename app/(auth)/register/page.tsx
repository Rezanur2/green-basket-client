import { AuthScreen } from "@/features/auth/auth-screen"
import { redirectIfAuthenticated } from "@/features/auth/guest-guard"

export const dynamic = "force-dynamic"
export const metadata = { title: "Register" }

export default async function RegisterPage() {
  await redirectIfAuthenticated()
  return <AuthScreen mode="register" />
}
