/** Create-agent page. */
import { Navigate, useNavigate } from "react-router"
import { useAuth } from "../../../auth"
import { createAgent, type AgentInput, type AgentRecord } from "../../../agents/api"
import { AgentForm } from "../AgentForm"

/** Collect a new agent and save it. */
export function CreateAgentPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  if (!user) return <Navigate to="/sign-in" replace />

  const save = async (input: AgentInput): Promise<AgentRecord> => {
    return createAgent(input)
  }

  return (
    <AgentForm
      title="Create AI Agent"
      onSubmit={save}
      onSaved={() => navigate("/agents", { replace: true })}
    />
  )
}
