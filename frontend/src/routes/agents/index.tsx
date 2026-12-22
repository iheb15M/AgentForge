/** List the signed-in user's agents. */
import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router"
import { useAuth } from "../../auth"
import { HeroBackdrop } from "../../components"
import { listAgents, type AgentRecord } from "../../agents/api"
import { getContrastingInk } from "../../types"
import agentBuilding from "../../assets/images/agent-building.png"

/** Show the agent image or a colored initial. */
function AgentAvatar({ agent }: { agent: AgentRecord }) {
  if (agent.image_url) {
    return <img src={agent.image_url} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
  }
  return (
    <span
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[20px] font-semibold"
      style={{ backgroundColor: agent.theme_color, color: getContrastingInk(agent.theme_color) }}
    >
      {agent.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** Show the agent list or the empty create prompt. */
export function AgentsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [agents, setAgents] = useState<AgentRecord[]>([])
  const [error, setError] = useState("")
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    listAgents()
      .then((items) => {
        if (!cancelled) setAgents(items)
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not load agents")
      })
      .finally(() => {
        if (!cancelled) setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  if (!user) return <Navigate to="/sign-in" replace />
  if (!loaded) return <main className="min-h-screen bg-[#090A0C]" />

  if (agents.length === 0 && !error) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090A0C] px-6 text-white">
        <HeroBackdrop />
        <button
          type="button"
          onClick={() => {
            logout()
            navigate("/")
          }}
          className="forge-focus absolute top-6 right-6 z-10 cursor-pointer rounded-[8px] border border-[#353B45] bg-[#14181E]/90 px-4 py-2 text-[13px] font-medium text-[#F2F4F8] hover:border-[#4E5664]"
        >
          Sign out
        </button>
        <p className="relative z-10 mt-6 text-center font-display text-[22px] font-bold tracking-[-0.02em]">
          You don't have an agent yet
        </p>
        <div className="relative z-10 w-[min(88vw,520px)]">
          <img src={agentBuilding} alt="" className="studio-building w-full" />
        </div>
        <button
          type="button"
          onClick={() => navigate("/agents/create")}
          className="forge-btn-primary forge-focus relative z-10 mt-8 h-12 cursor-pointer rounded-[9px] px-8 text-[15px] font-semibold"
        >
          Create AI Agent
        </button>
      </main>
    )
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090A0C] px-6 py-16 text-white">
      <HeroBackdrop />
      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[32px] font-bold tracking-[-0.03em]">Your agents</h1>
            <p className="mt-2 text-[14px] text-[#9AA2AF]">Only the agents you created appear here.</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                logout()
                navigate("/")
              }}
              className="forge-focus cursor-pointer rounded-[8px] border border-[#353B45] bg-[#14181E]/90 px-4 py-2 text-[13px] font-medium text-[#F2F4F8] hover:border-[#4E5664]"
            >
              Sign out
            </button>
            <Link
              to="/agents/create"
              className="forge-btn-primary forge-focus inline-flex h-11 items-center rounded-[8px] px-5 text-[14px] font-semibold"
            >
              Create AI Agent
            </Link>
          </div>
        </div>
        {error && <p className="mt-6 text-[13px] text-rose-400">{error}</p>}
        {agents.length > 0 && (
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {agents.map((agent) => (
              <li key={agent.id}>
                <Link
                  to={`/agents/${agent.id}`}
                  className="forge-focus flex gap-4 rounded-[12px] border border-[#353B45] bg-[#14181E] p-5 hover:border-[#4E5664]"
                >
                  <AgentAvatar agent={agent} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display truncate text-[20px] font-bold tracking-[-0.02em]">{agent.name}</h2>
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: agent.theme_color }}
                        aria-label={`Theme color ${agent.theme_color}`}
                      />
                    </div>
                    <p className="mt-1 text-[13px] text-[#A2AAB7]">
                      {agent.persona} · {agent.tone} · {agent.status}
                    </p>
                    <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-[#E6E9EF]">{agent.description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
