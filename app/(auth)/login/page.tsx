import { AuthScreen } from "@/features/auth/auth-screen"
import { redirectIfAuthenticated } from "@/features/auth/guest-guard"

export const dynamic = "force-dynamic"
export const metadata = { title: "Login" }

export default async function LoginPage() {
  await redirectIfAuthenticated()
  return <AuthScreen mode="login" />
}
