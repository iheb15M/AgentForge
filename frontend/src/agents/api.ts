/** API calls for agents, uploads, and public chat. */
const TOKEN_KEY = "agentforge.token"
const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

export const AGENT_STATUSES = ["active", "paused", "pending", "queued"] as const
export type AgentStatus = (typeof AGENT_STATUSES)[number]

export type AgentRecord = {
  id: number
  name: string
  description: string
  tone: string
  persona: string
  response_length: string
  languages: string[]
  theme_color: string
  image_url: string | null
  token: string
  status: AgentStatus
}

export type PublicAgent = {
  name: string
  description: string
  tone: string
  persona: string
  response_length: string
  languages: string[]
  theme_color: string
  image_url: string | null
  status: AgentStatus
}

export type AgentInput = {
  name: string
  description: string
  tone: string
  persona: string
  response_length: string
  languages: string[]
  theme_color: string
  image_url: string | null
}

/** Read an API error message. */
async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown }
    if (typeof body.detail === "string") return body.detail
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: string }
      if (first.msg) return first.msg.replace(/^Value error, /, "")
    }
  } catch {
    // The response was not JSON.
  }
  return "Something went wrong. Try again."
}

/** Build headers with the stored access token. */
function authHeaders(): HeadersInit {
  const token = localStorage.getItem(TOKEN_KEY)
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  }
}

/** List the signed-in user's agents. */
export async function listAgents(): Promise<AgentRecord[]> {
  const response = await fetch(`${API_BASE}/agents`, { headers: authHeaders() })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as AgentRecord[]
}

export type ChatMessageRecord = {
  id: number
  role: "visitor" | "agent"
  content: string
  created_at: string
}

export type ChatDiscussionSummary = {
  id: string
  created_at: string
  last_message_at: string
  preview: string
}

export type ChatDiscussionDetail = {
  id: string
  created_at: string
  last_message_at: string
  messages: ChatMessageRecord[]
}

export type PublicChatState = {
  discussion_id: string | null
  messages: ChatMessageRecord[]
}

/** Load public details for an embed token. */
export async function getPublicAgent(token: string): Promise<PublicAgent> {
  const response = await fetch(`${API_BASE}/embed/agents/${encodeURIComponent(token)}`)
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as PublicAgent
}

/** Restore the current visitor discussion from the chat cookie. */
export async function getPublicChat(token: string): Promise<PublicChatState> {
  const response = await fetch(`${API_BASE}/embed/agents/${encodeURIComponent(token)}/chat`, {
    credentials: "include",
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as PublicChatState
}

/** Start a new visitor discussion and replace the chat cookie. */
export async function startPublicChat(token: string): Promise<PublicChatState> {
  const response = await fetch(`${API_BASE}/embed/agents/${encodeURIComponent(token)}/chat/new`, {
    method: "POST",
    credentials: "include",
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as PublicChatState
}

/** Send a visitor message and return the reply. */
export async function sendPublicChat(token: string, message: string): Promise<string> {
  const response = await fetch(`${API_BASE}/embed/agents/${encodeURIComponent(token)}/chat`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  })
  if (!response.ok) throw new Error(await readError(response))
  const body = (await response.json()) as { reply: string }
  return body.reply
}

/** List stored discussions for an owned agent. */
export async function listAgentChats(agentId: number): Promise<ChatDiscussionSummary[]> {
  const response = await fetch(`${API_BASE}/agents/${agentId}/chats`, { headers: authHeaders() })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as ChatDiscussionSummary[]
}

/** Load one stored discussion for an owned agent. */
export async function getAgentChat(agentId: number, discussionId: string): Promise<ChatDiscussionDetail> {
  const response = await fetch(`${API_BASE}/agents/${agentId}/chats/${encodeURIComponent(discussionId)}`, {
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as ChatDiscussionDetail
}

/** Load one owned agent. */
export async function getAgent(id: number): Promise<AgentRecord> {
  const response = await fetch(`${API_BASE}/agents/${id}`, { headers: authHeaders() })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as AgentRecord
}

/** Create an agent. */
export async function createAgent(input: AgentInput): Promise<AgentRecord> {
  const response = await fetch(`${API_BASE}/agents`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as AgentRecord
}

/** Update an owned agent. */
export async function updateAgent(
  id: number,
  input: Partial<AgentInput> & { status?: AgentStatus },
): Promise<AgentRecord> {
  const response = await fetch(`${API_BASE}/agents/${id}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as AgentRecord
}

/** Delete an owned agent after password confirmation. */
export async function deleteAgent(id: number, password: string): Promise<void> {
  const response = await fetch(`${API_BASE}/agents/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
    body: JSON.stringify({ password }),
  })
  if (!response.ok) throw new Error(await readError(response))
}

/** Upload an agent image and return its public URL. */
export async function uploadAgentImage(file: File): Promise<string> {
  const response = await fetch(`${API_BASE}/agents/uploads`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ content_type: file.type }),
  })
  if (!response.ok) throw new Error(await readError(response))
  const ticket = (await response.json()) as { upload_url: string; image_url: string }
  const uploaded = await fetch(ticket.upload_url, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  })
  if (!uploaded.ok) throw new Error("Could not upload the image.")
  return ticket.image_url
}

export type KnowledgeFileRecord = {
  id: number
  filename: string
  content_type: string
  size_bytes: number
  file_url: string
}

const KNOWLEDGE_TYPES: Record<string, string> = {
  md: "text/markdown",
  txt: "text/plain",
  pdf: "application/pdf",
}

export const MAX_KNOWLEDGE_FILES = 10
export const MAX_KNOWLEDGE_FILE_BYTES = 10 * 1024 * 1024

/** Return the knowledge content type for a file, or null if it is not allowed. */
export function knowledgeContentType(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
  return KNOWLEDGE_TYPES[extension] ?? null
}

/** List knowledge files for an owned agent. */
export async function listKnowledgeFiles(agentId: number): Promise<KnowledgeFileRecord[]> {
  const response = await fetch(`${API_BASE}/agents/${agentId}/knowledge`, { headers: authHeaders() })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as KnowledgeFileRecord[]
}

/** Upload a knowledge file with a backend ticket, then attach it to the agent. */
export async function uploadKnowledgeFile(agentId: number, file: File): Promise<KnowledgeFileRecord> {
  const contentType = knowledgeContentType(file)
  if (!contentType) throw new Error("Knowledge files must be .md, .txt, or .pdf.")
  const response = await fetch(`${API_BASE}/agents/knowledge/uploads`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ content_type: contentType }),
  })
  if (!response.ok) throw new Error(await readError(response))
  const ticket = (await response.json()) as { upload_url: string; file_url: string }
  const uploaded = await fetch(ticket.upload_url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  })
  if (!uploaded.ok) throw new Error("Could not upload the knowledge file.")
  const attached = await fetch(`${API_BASE}/agents/${agentId}/knowledge`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      filename: file.name,
      content_type: contentType,
      file_url: ticket.file_url,
      size_bytes: file.size,
    }),
  })
  if (!attached.ok) throw new Error(await readError(attached))
  return (await attached.json()) as KnowledgeFileRecord
}

/** Delete one knowledge file from an owned agent. */
export async function deleteKnowledgeFile(agentId: number, fileId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/agents/${agentId}/knowledge/${fileId}`, {
    method: "DELETE",
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await readError(response))
}

/** Enqueue knowledge processing after files are attached. */
export async function processKnowledge(agentId: number): Promise<AgentRecord> {
  const response = await fetch(`${API_BASE}/agents/${agentId}/knowledge/process`, {
    method: "POST",
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as AgentRecord
}
