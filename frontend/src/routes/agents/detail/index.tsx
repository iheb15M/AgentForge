/** Agent detail, deploy snippet, preview, and delete. */
import { useEffect, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { Link, Navigate, useNavigate, useParams } from "react-router"
import { ArrowLeft, Copy } from "lucide-react"
import { useAuth } from "../../../auth"
import { ChatMarkdown, HeroBackdrop } from "../../../components"
import {
  AGENT_STATUSES,
  deleteAgent,
  getAgent,
  getAgentChat,
  listAgentChats,
  updateAgent,
  type AgentRecord,
  type AgentStatus,
  type ChatDiscussionDetail,
  type ChatDiscussionSummary,
} from "../../../agents/api"
import { getContrastingInk } from "../../../types"

/** Build the website embed snippet for this agent. */
function embedSnippet(token: string, openByDefault: boolean): string {
  const safe = token.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  const open = openByDefault ? " data-open" : ""
  return `<script src="${window.location.origin}/agentforge.js" data-token="${safe}"${open}></script>`
}

/** Show a copyable deploy value. */
function DeployLine({
  label,
  value,
  copyLabel,
}: {
  label: string
  value: string
  copyLabel: string
}) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section aria-label={label} className="forge-surface w-full rounded-[10px] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap text-[#F2F4F8]">{label}</h2>
        <button
          type="button"
          onClick={copy}
          className="forge-focus inline-flex h-[24px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[5px] border border-[#353B45] bg-[#1C2027] px-2 text-[10.5px] font-medium whitespace-nowrap text-[#D9DDE4] hover:border-[#4E5664]"
        >
          <Copy className="h-3 w-3 text-[#B6BDC8]" aria-hidden="true" />
          <span>{copied ? "Copied" : copyLabel}</span>
        </button>
      </div>
      <code
        title={value}
        className="mt-1.5 block truncate font-mono text-[11px] font-normal tracking-[-0.01em] text-[#B8C0CA] xl:text-[11.5px]"
      >
        {value}
      </code>
    </section>
  )
}

/** Show one agent, its embed code, and a chat preview. */
export function AgentDetailPage() {
  const { user } = useAuth()
  const { agentId } = useParams()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentRecord | null>(null)
  const [error, setError] = useState("")
  const [openByDefault, setOpenByDefault] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [password, setPassword] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const [statusError, setStatusError] = useState("")
  const [savingStatus, setSavingStatus] = useState(false)
  const [chats, setChats] = useState<ChatDiscussionSummary[]>([])
  const [chatError, setChatError] = useState("")
  const [openChat, setOpenChat] = useState<ChatDiscussionDetail | null>(null)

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

  useEffect(() => {
    if (!user || !agentId || agent?.status !== "queued") return
    let cancelled = false
    const timer = window.setInterval(() => {
      void getAgent(Number(agentId))
        .then((current) => {
          if (!cancelled) setAgent(current)
        })
        .catch(() => undefined)
    }, 2500)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [user, agentId, agent?.status])

  useEffect(() => {
    if (!user || !agentId) return
    let cancelled = false
    listAgentChats(Number(agentId))
      .then((items) => {
        if (!cancelled) setChats(items)
      })
      .catch((caught: unknown) => {
        if (!cancelled) setChatError(caught instanceof Error ? caught.message : "Could not load chat history.")
      })
    return () => {
      cancelled = true
    }
  }, [user, agentId])

  const closeDelete = () => {
    setConfirmingDelete(false)
    setPassword("")
    setDeleteError("")
  }

  useEffect(() => {
    if (!confirmingDelete) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDelete()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [confirmingDelete])

  if (!user) return <Navigate to="/sign-in" replace />

  const remove = async (event: FormEvent) => {
    event.preventDefault()
    if (!agent || !password) return
    setDeleteError("")
    try {
      await deleteAgent(agent.id, password)
      navigate("/agents", { replace: true })
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "Password is incorrect")
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090A0C] px-6 py-16 text-white">
      <HeroBackdrop />
      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <Link
          to="/agents"
          className="inline-flex items-center gap-1.5 text-[13px] text-[#A2AAB7] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Your agents
        </Link>
        {error && <p className="mt-8 text-[14px] text-rose-400">{error}</p>}
        {!agent && !error && <p className="mt-8 text-[14px] text-[#9AA2AF]">Loading agent</p>}
        {agent && (
          <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_380px]">
          <article className="rounded-[12px] border border-[#353B45] bg-[#14181E] p-6">
            <div className="flex items-center gap-4">
              {agent.image_url ? (
                <img src={agent.image_url} alt="" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full text-[24px] font-semibold"
                  style={{ backgroundColor: agent.theme_color, color: getContrastingInk(agent.theme_color) }}
                >
                  {agent.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h1 className="font-display truncate text-[28px] font-bold tracking-[-0.03em]">{agent.name}</h1>
                  <span
                    className="h-6 w-6 shrink-0 rounded-full border border-white/20"
                    style={{ backgroundColor: agent.theme_color }}
                    aria-label={`Theme color ${agent.theme_color}`}
                  />
                </div>
                <p className="mt-1 text-[14px] text-[#A2AAB7]">
                  {agent.persona} · {agent.tone} · {agent.status}
                </p>
              </div>
            </div>
            <p className="mt-6 text-[15px] leading-relaxed text-[#E6E9EF]">{agent.description}</p>
            <label className="mt-6 block">
              <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Status</span>
              <select
                value={agent.status}
                disabled={savingStatus}
                onChange={async (event) => {
                  const status = event.target.value as AgentStatus
                  setStatusError("")
                  setSavingStatus(true)
                  try {
                    setAgent(await updateAgent(agent.id, { status }))
                  } catch (caught) {
                    setStatusError(caught instanceof Error ? caught.message : "Could not update status.")
                  } finally {
                    setSavingStatus(false)
                  }
                }}
                className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
              >
                {AGENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            {statusError && <p className="mt-2 text-[13px] text-rose-400">{statusError}</p>}
            {agent.status !== "active" && (
              <p className="mt-2 text-[13px] text-[#A2AAB7]">
                This agent is {agent.status} and cannot reply until it is active.
              </p>
            )}
            <div className="mt-6 flex items-center justify-between gap-3">
              <span id="open-by-default-label" className="text-[13px] text-[#F2F4F8]">
                Open chat by default
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={openByDefault}
                aria-labelledby="open-by-default-label"
                onClick={() => setOpenByDefault((current) => !current)}
                className={`forge-focus relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 ${
                  openByDefault ? "bg-[var(--accent)]" : "bg-[#4A4E58]"
                }`}
              >
                <span
                  className={`inline-block h-[16px] w-[16px] rounded-full transition-transform duration-150 ${
                    openByDefault ? "translate-x-[20px] bg-[var(--accent-ink)]" : "translate-x-[3px] bg-[#9BA2AF]"
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <DeployLine label="Permanent token" value={agent.token} copyLabel="Copy token" />
              <DeployLine
                label="Deploy to Website"
                value={embedSnippet(agent.token, openByDefault)}
                copyLabel="Copy Code"
              />
            </div>
            <section className="mt-6">
              <h2 className="text-[13px] font-medium tracking-[-0.01em] text-[#F2F4F8]">Chat history</h2>
              {chatError && <p className="mt-2 text-[13px] text-rose-400">{chatError}</p>}
              {chats.length === 0 && !chatError ? (
                <p className="mt-2 text-[13px] text-[#A2AAB7]">No discussions yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {chats.map((chat) => (
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => {
                          void getAgentChat(agent.id, chat.id)
                            .then(setOpenChat)
                            .catch((caught: unknown) => {
                              setChatError(caught instanceof Error ? caught.message : "Could not load that discussion.")
                            })
                        }}
                        className="forge-focus w-full cursor-pointer rounded-[8px] border border-[#353B45] px-3 py-2 text-left hover:border-[#4E5664]"
                      >
                        <p className="truncate text-[13px] text-[#E6E9EF]">{chat.preview || "Empty discussion"}</p>
                        <p className="mt-1 text-[11px] text-[#A2AAB7]">
                          {new Date(chat.last_message_at).toLocaleString()}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {openChat && (
                <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-[8px] border border-[#353B45] bg-[#090A0C] p-3">
                  {openChat.messages.map((message) => (
                    <div
                      key={message.id}
                      className={
                        message.role === "visitor"
                          ? "ml-6 rounded-[10px] bg-[#1C2027] px-3 py-2 text-[13px] text-[#E6E9EF]"
                          : "mr-6 rounded-[10px] bg-[#14181E] px-3 py-2 text-[13px] text-[#E6E9EF]"
                      }
                    >
                      <ChatMarkdown text={message.content} />
                    </div>
                  ))}
                </div>
              )}
            </section>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to={`/agents/${agent.id}/edit`}
                className="forge-focus rounded-[8px] border border-[#353B45] px-3 py-2 text-[13px] hover:border-[#4E5664]"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="forge-focus cursor-pointer rounded-[8px] border border-[#353B45] px-3 py-2 text-[13px] text-rose-300 hover:border-[#4E5664]"
              >
                Delete
              </button>
            </div>
            {confirmingDelete &&
              createPortal(
                <div
                  className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 px-6"
                  onClick={closeDelete}
                >
                  <form
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-agent-title"
                    onClick={(event) => event.stopPropagation()}
                    onSubmit={remove}
                    className="w-full max-w-md rounded-[12px] border border-[#353B45] bg-[#14181E] p-6 text-white"
                  >
                    <h2 id="delete-agent-title" className="font-display text-[22px] font-bold tracking-[-0.02em]">
                      Delete {agent.name}
                    </h2>
                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">
                        Enter your password to confirm
                      </span>
                      <input
                        type="password"
                        required
                        autoFocus
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
                      />
                    </label>
                    {deleteError && <p className="mt-3 text-[13px] text-rose-400">{deleteError}</p>}
                    <div className="mt-5 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={closeDelete}
                        className="forge-focus cursor-pointer rounded-[8px] border border-[#353B45] px-3 py-2 text-[13px] hover:border-[#4E5664]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="forge-focus cursor-pointer rounded-[8px] bg-rose-500 px-3 py-2 text-[13px] font-semibold text-white hover:bg-rose-400"
                      >
                        Confirm delete
                      </button>
                    </div>
                  </form>
                </div>,
                document.body,
              )}
          </article>
          <aside aria-label="Chat preview" className="md:sticky md:top-8">
            <iframe
              title={`${agent.name} chat preview`}
              src={`/embed/${encodeURIComponent(agent.token)}`}
              className="h-[560px] w-full rounded-[16px] border border-[#353B45] bg-[#090A0C]"
            />
          </aside>
          </div>
        )}
      </div>
    </main>
  )
}
