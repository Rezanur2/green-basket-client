import { AuthScreen } from "@/features/auth/auth-screen"

export const metadata = { title: "Register" }

export default function RegisterPage() {
  return <AuthScreen mode="register" />
}
