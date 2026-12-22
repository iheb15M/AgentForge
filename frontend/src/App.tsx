/** App routes and session gate. */
import type { ReactNode } from "react"
import { Navigate, Route, Routes, useLocation } from "react-router"
import { useAuth } from "./auth"
import { LogoLoader, PageFade } from "./components"
import { AgentsPage } from "./routes/agents"
import { CreateAgentPage } from "./routes/agents/create"
import { AgentDetailPage } from "./routes/agents/detail"
import { EditAgentPage } from "./routes/agents/edit"
import { EmbedChatPage } from "./routes/embed"
import { HomePage } from "./routes/home"
import { SignInPage } from "./routes/sign-in"
import { SignUpPage } from "./routes/sign-up"

/** Wait until the stored session is checked. */
function SessionGate({ children }: { children: ReactNode }) {
  const { loading } = useAuth()
  if (loading) return <div className="min-h-screen bg-[#090A0C]" />
  return children
}

/** Choose embed routes or the main site routes. */
export default function App() {
  const { pathname } = useLocation()
  const embed = pathname.startsWith("/embed/")

  return (
    <>
      {embed ? null : <LogoLoader />}
      <SessionGate>
        {embed ? (
          <Routes>
            <Route path="/embed/:token" element={<EmbedChatPage />} />
          </Routes>
        ) : (
          <PageFade>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/sign-up" element={<SignUpPage />} />
              <Route path="/studio" element={<Navigate to="/agents" replace />} />
              <Route path="/agents" element={<AgentsPage />} />
              <Route path="/agents/create" element={<CreateAgentPage />} />
              <Route path="/agents/:agentId" element={<AgentDetailPage />} />
              <Route path="/agents/:agentId/edit" element={<EditAgentPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageFade>
        )}
      </SessionGate>
    </>
  )
}
