import { AuthScreen } from "@/features/auth/auth-screen"

export const metadata = { title: "Login" }

export default function LoginPage() {
  return <AuthScreen mode="login" />
}
