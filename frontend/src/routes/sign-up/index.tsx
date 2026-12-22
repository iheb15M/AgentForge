/** Sign-up page. */
import { Navigate } from "react-router"
import { useAuth } from "../../auth"
import { AuthPage } from "../../components"

/** Show sign-up, or send signed-in users to their agents. */
export function SignUpPage() {
  const { user } = useAuth()
  if (user) return <Navigate to="/agents" replace />
  return <AuthPage mode="signup" />
}
