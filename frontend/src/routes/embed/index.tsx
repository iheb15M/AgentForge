/** Public chat page used by the embed bubble. */
import { useEffect, useRef, useState, type FormEvent } from "react"
import { useParams } from "react-router"
import {
  getPublicAgent,
  getPublicChat,
  sendPublicChat,
  startPublicChat,
  type ChatMessageRecord,
  type PublicAgent,
} from "../../agents/api"
import { ChatMarkdown } from "../../components"
import { getContrastingInk } from "../../types"

type ChatLine = {
  id: number
  from: "agent" | "visitor"
  text: string
}

/** First message shown in the chat. */
function greeting(agent: PublicAgent): string {
  if (agent.status !== "active") {
    return `This agent is ${agent.status} and cannot reply right now.`
  }
  return `Hi, I'm ${agent.name}. ${agent.description}`
}

/** Convert stored discussion messages into chat lines. */
function linesFromHistory(agent: PublicAgent, messages: ChatMessageRecord[]): ChatLine[] {
  if (messages.length === 0) {
    return [{ id: 0, from: "agent", text: greeting(agent) }]
  }
  return messages.map((message) => ({
    id: message.id,
    from: message.role === "visitor" ? "visitor" : "agent",
    text: message.content,
  }))
}

/** Load the agent and let a visitor chat with it. */
export function EmbedChatPage() {
  const { token } = useParams()
  const [agent, setAgent] = useState<PublicAgent | null>(null)
  const [missing, setMissing] = useState(false)
  const [lines, setLines] = useState<ChatLine[]>([])
  const [draft, setDraft] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(1)
  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!token) {
      setMissing(true)
      return
    }
    let cancelled = false
    Promise.all([getPublicAgent(token), getPublicChat(token)])
      .then(([found, chat]) => {
        if (cancelled) return
        setAgent(found)
        const restored = linesFromHistory(found, chat.messages)
        setLines(restored)
        nextId.current = restored.reduce((max, line) => Math.max(max, line.id), 0) + 1
      })
      .catch(() => {
        if (!cancelled) setMissing(true)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (!agent) return
    window.parent.postMessage({ type: "agentforge:theme", theme_color: agent.theme_color }, "*")
  }, [agent])

  useEffect(() => {
    const thread = threadRef.current
    if (thread) thread.scrollTop = thread.scrollHeight
  }, [lines, pending, error])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !agent || !token || pending) return
    const visitorId = nextId.current++
    setLines((current) => [...current, { id: visitorId, from: "visitor", text }])
    setDraft("")
    setError(null)
    setPending(true)
    try {
      const reply = await sendPublicChat(token, text)
      const agentId = nextId.current++
      setLines((current) => [...current, { id: agentId, from: "agent", text: reply }])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chat is unavailable")
    } finally {
      setPending(false)
    }
  }

  const newChat = async () => {
    if (!agent || !token || pending) return
    setError(null)
    setPending(true)
    try {
      await startPublicChat(token)
      setLines([{ id: 0, from: "agent", text: greeting(agent) }])
      nextId.current = 1
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start a new chat.")
    } finally {
      setPending(false)
    }
  }

  if (missing) {
    return (
      <main className="flex h-dvh items-center justify-center bg-[#090A0C] px-6 text-center text-[14px] text-[#A2AAB7]">
        This agent is unavailable.
      </main>
    )
  }

  if (!agent) {
    return <main className="h-dvh bg-[#090A0C]" />
  }

  const ink = getContrastingInk(agent.theme_color)

  return (
    <main className="flex h-dvh flex-col bg-[#090A0C] text-white">
      <header className="flex items-center gap-3 border-b border-[#353B45] px-4 py-3">
        {agent.image_url ? (
          <img src={agent.image_url} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold"
            style={{ backgroundColor: agent.theme_color, color: ink }}
          >
            {agent.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[16px] font-bold tracking-[-0.02em]">{agent.name}</h1>
          <p className="truncate text-[12px] text-[#A2AAB7]">
            {agent.persona} · {agent.tone}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void newChat()}
          disabled={pending}
          className="forge-focus shrink-0 cursor-pointer rounded-[8px] border border-[#353B45] px-2.5 py-1.5 text-[12px] text-[#A2AAB7] hover:border-[#4E5664] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          New chat
        </button>
      </header>
      <div ref={threadRef} className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.from === "visitor"
                ? "ml-8 rounded-[12px] px-3 py-2 text-[14px] leading-relaxed"
                : "mr-8 rounded-[12px] bg-[#14181E] px-3 py-2 text-[14px] leading-relaxed text-[#E6E9EF]"
            }
            style={
              line.from === "visitor" ? { backgroundColor: agent.theme_color, color: ink } : undefined
            }
          >
            <ChatMarkdown text={line.text} />
          </div>
        ))}
        {pending ? (
          <p className="mr-8 rounded-[12px] bg-[#14181E] px-3 py-2 text-[14px] leading-relaxed text-[#A2AAB7]">
            …
          </p>
        ) : null}
        {error ? (
          <p className="mr-8 rounded-[12px] bg-[#14181E] px-3 py-2 text-[14px] leading-relaxed text-[#A2AAB7]">
            {error}
          </p>
        ) : null}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-[#353B45] p-3">
        <label className="sr-only" htmlFor="agentforge-message">
          Message
        </label>
        <input
          id="agentforge-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={`Message ${agent.name}`}
          disabled={pending}
          className="forge-field h-11 min-w-0 flex-1 rounded-[8px] px-3 text-[14px]"
        />
        <button
          type="submit"
          disabled={pending}
          className="forge-focus h-11 cursor-pointer rounded-[8px] px-4 text-[14px] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          style={{ backgroundColor: agent.theme_color, color: ink }}
        >
          Send
        </button>
      </form>
    </main>
  )
}
