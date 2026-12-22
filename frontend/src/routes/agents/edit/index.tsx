/** Edit-agent page. */
import { useEffect, useState } from "react"
import { Navigate, useNavigate, useParams } from "react-router"
import { useAuth } from "../../../auth"
import { HeroBackdrop } from "../../../components"
import { getAgent, updateAgent, type AgentInput, type AgentRecord } from "../../../agents/api"
import { AgentForm } from "../AgentForm"

/** Load an owned agent and save edits. */
export function EditAgentPage() {
  const { user } = useAuth()
  const { agentId } = useParams()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentRecord | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!user || !agentId) return
    let cancelled = false
    getAgent(Number(agentId))
      .then((current) => {
        if (!cancelled) setAgent(current)
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Agent not found")
      })
    return () => {
      cancelled = true
    }
  }, [user, agentId])

  if (!user) return <Navigate to="/sign-in" replace />

  const save = async (input: AgentInput) => {
    return updateAgent(Number(agentId), input)
  }

  return (
    <>
      <HeroBackdrop />
      {error && (
        <main className="relative z-10 flex min-h-screen items-center justify-center bg-[#090A0C] px-6 text-white">
          <p className="text-[14px] text-rose-400">{error}</p>
        </main>
      )}
      {!agent && !error && (
        <main className="relative z-10 flex min-h-screen items-center justify-center bg-[#090A0C] text-[14px] text-[#9AA2AF]">
          Loading agent
        </main>
      )}
      {agent && (
        <AgentForm
          title="Edit agent"
          agentId={agent.id}
          initial={{
            name: agent.name,
            description: agent.description,
            tone: agent.tone,
            persona: agent.persona,
            response_length: agent.response_length,
            languages: agent.languages,
            theme_color: agent.theme_color,
            image_url: agent.image_url,
          }}
          onSubmit={save}
          onSaved={() => navigate("/agents", { replace: true })}
        />
      )}
    </>
  )
}
