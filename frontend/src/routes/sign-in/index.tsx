/** Sign-in page. */
import { Navigate } from "react-router"
import { useAuth } from "../../auth"
import { AuthPage } from "../../components"

/** Show sign-in, or send signed-in users to their agents. */
export function SignInPage() {
  const { user } = useAuth()
  if (user) return <Navigate to="/agents" replace />
  return <AuthPage mode="signin" />
}
