/** Multi-step form for creating or editing an agent. */
import { type FormEvent, useEffect, useState } from "react"
import { Link } from "react-router"
import { ArrowLeft } from "lucide-react"
import { ChatMarkdown, HeroBackdrop } from "../../components"
import {
  DEFAULT_ACCENT,
  LANGUAGE_OPTIONS,
  PERSONA_OPTIONS,
  RESPONSE_LENGTH_OPTIONS,
  TONE_OPTIONS,
  getContrastingInk,
} from "../../types"
import {
  MAX_KNOWLEDGE_FILE_BYTES,
  MAX_KNOWLEDGE_FILES,
  deleteKnowledgeFile,
  knowledgeContentType,
  listKnowledgeFiles,
  processKnowledge,
  updateAgent,
  uploadAgentImage,
  uploadKnowledgeFile,
  type AgentInput,
  type AgentRecord,
  type KnowledgeFileRecord,
} from "../../agents/api"

const STEPS = ["Identity", "Knowledge", "Look", "Preview"] as const

type AgentFormProps = {
  title: string
  agentId?: number
  initial?: AgentInput
  onSubmit: (input: AgentInput) => Promise<AgentRecord>
  onSaved: () => void
}

type PendingKnowledgeFile = {
  key: string
  file: File
}

/** Format a byte size for the knowledge file list. */
function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

/** Walk through identity, knowledge, look, and preview, then save. */
export function AgentForm({ title, agentId, initial, onSubmit, onSaved }: AgentFormProps) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState(initial?.name ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [persona, setPersona] = useState(initial?.persona ?? PERSONA_OPTIONS[0])
  const [tone, setTone] = useState(initial?.tone ?? TONE_OPTIONS[0])
  const [responseLength, setResponseLength] = useState(initial?.response_length ?? "Balanced")
  const [languages, setLanguages] = useState<string[]>(initial?.languages ?? ["English"])
  const [themeColor, setThemeColor] = useState(initial?.theme_color ?? DEFAULT_ACCENT)
  const [imageUrl] = useState(initial?.image_url ?? null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [savedAgentId, setSavedAgentId] = useState<number | null>(agentId ?? null)
  const [savedKnowledge, setSavedKnowledge] = useState<KnowledgeFileRecord[]>([])
  const [pendingKnowledge, setPendingKnowledge] = useState<PendingKnowledgeFile[]>([])
  const [removedKnowledgeIds, setRemovedKnowledgeIds] = useState<number[]>([])
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!agentId) return
    let cancelled = false
    listKnowledgeFiles(agentId)
      .then((files) => {
        if (!cancelled) setSavedKnowledge(files)
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load knowledge files.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [agentId])

  const identityReady = name.trim().length > 0 && description.trim().length > 0 && languages.length > 0
  const visibleSavedKnowledge = savedKnowledge.filter((item) => !removedKnowledgeIds.includes(item.id))
  const knowledgeCount = visibleSavedKnowledge.length + pendingKnowledge.length

  const toggleLanguage = (language: string) => {
    setLanguages((current) =>
      current.includes(language) ? current.filter((item) => item !== language) : [...current, language],
    )
  }
  const shownImage = previewUrl ?? imageUrl

  const addKnowledgeFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    const next: PendingKnowledgeFile[] = []
    for (const selected of Array.from(list)) {
      if (!knowledgeContentType(selected)) {
        setError("Knowledge files must be .md, .txt, or .pdf.")
        return
      }
      if (selected.size > MAX_KNOWLEDGE_FILE_BYTES) {
        setError("Each knowledge file must be 10 MB or smaller.")
        return
      }
      if (selected.size < 1) {
        setError("Knowledge files cannot be empty.")
        return
      }
      next.push({ key: `${selected.name}-${selected.size}-${selected.lastModified}-${crypto.randomUUID()}`, file: selected })
    }
    if (knowledgeCount + next.length > MAX_KNOWLEDGE_FILES) {
      setError("An agent can have at most 10 knowledge files.")
      return
    }
    setError("")
    setPendingKnowledge((current) => [...current, ...next])
  }

  const goNext = () => {
    if (step === 0 && !identityReady) {
      setError("Name, description, and at least one language are required.")
      return
    }
    if (step === 1 && knowledgeCount < 1) {
      setError("At least one knowledge file is required.")
      return
    }
    setError("")
    setStep((current) => Math.min(current + 1, STEPS.length - 1))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (step < STEPS.length - 1) {
      goNext()
      return
    }
    if (!identityReady) {
      setStep(0)
      setError("Name, description, and at least one language are required.")
      return
    }
    if (knowledgeCount < 1) {
      setStep(1)
      setError("At least one knowledge file is required.")
      return
    }
    setError("")
    setSubmitting(true)
    try {
      const nextImage = file ? await uploadAgentImage(file) : imageUrl
      const payload = {
        name: name.trim(),
        description: description.trim(),
        persona,
        tone,
        response_length: responseLength,
        languages,
        theme_color: themeColor,
        image_url: nextImage,
      }
      const saved = savedAgentId ? await updateAgent(savedAgentId, payload) : await onSubmit(payload)
      setSavedAgentId(saved.id)

      const remaining = [...pendingKnowledge]
      while (remaining.length > 0) {
        const current = remaining[0]
        const attached = await uploadKnowledgeFile(saved.id, current.file)
        remaining.shift()
        setPendingKnowledge([...remaining])
        setSavedKnowledge((files) => [...files, attached])
      }

      const knowledgeChanged = pendingKnowledge.length > 0 || removedKnowledgeIds.length > 0
      for (const fileId of removedKnowledgeIds) {
        await deleteKnowledgeFile(saved.id, fileId)
      }
      setRemovedKnowledgeIds([])
      setSavedKnowledge((current) => current.filter((item) => !removedKnowledgeIds.includes(item.id)))

      if (!agentId || knowledgeChanged || saved.status === "pending") {
        await processKnowledge(saved.id)
      }
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.")
      setSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090A0C] text-white">
      <HeroBackdrop />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center px-6 py-16">
        <Link
          to="/agents"
          className="forge-focus mb-8 inline-flex w-fit items-center gap-1.5 rounded text-[13px] text-[#A2AAB7] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to agents
        </Link>
        <h1 className="font-display text-[28px] font-bold tracking-[-0.03em]">{title}</h1>
        <ol className="mt-6 flex flex-wrap gap-2">
          {STEPS.map((label, index) => (
            <li
              key={label}
              className={`min-w-[7.5rem] flex-1 rounded-full px-3 py-1.5 text-center text-[12px] ${
                index === step
                  ? "bg-[#E1FF4E] font-semibold text-[#0A0B0D]"
                  : "border border-[#353B45] text-[#A2AAB7]"
              }`}
            >
              {index + 1}. {label}
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {/* Identity fields */}
          {step === 0 && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Name</span>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Persona</span>
                <select
                  value={persona}
                  onChange={(event) => setPersona(event.target.value)}
                  className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
                >
                  {PERSONA_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Tone</span>
                <select
                  value={tone}
                  onChange={(event) => setTone(event.target.value)}
                  className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
                >
                  {TONE_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Response length</span>
                <select
                  value={responseLength}
                  onChange={(event) => setResponseLength(event.target.value)}
                  className="forge-field h-11 w-full rounded-[8px] px-3 text-[14px]"
                >
                  {RESPONSE_LENGTH_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <fieldset className="block">
                <legend className="mb-1.5 block text-[12px] text-[#A2AAB7]">Languages</legend>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((option) => {
                    const selected = languages.includes(option)
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => toggleLanguage(option)}
                        className={`forge-focus h-10 cursor-pointer rounded-[8px] px-3 text-[13px] ${
                          selected
                            ? "bg-[#E1FF4E] font-semibold text-[#0A0B0D]"
                            : "border border-[#353B45] text-[#A2AAB7] hover:border-[#4E5664]"
                        }`}
                      >
                        {option}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Description</span>
                <textarea
                  required
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  className="forge-field w-full rounded-[8px] px-3 py-2 text-[14px]"
                />
              </label>
            </>
          )}

          {/* Knowledge files */}
          {step === 1 && (
            <>
              <p className="text-[13px] leading-relaxed text-[#A2AAB7]">
                Upload at least one Markdown, text, or PDF file. These files become this agent&apos;s knowledge.
              </p>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Knowledge files</span>
                <input
                  type="file"
                  multiple
                  accept=".md,.txt,.pdf,text/markdown,text/plain,application/pdf"
                  onChange={(event) => {
                    addKnowledgeFiles(event.target.files)
                    event.target.value = ""
                  }}
                  className="forge-field w-full rounded-[8px] px-3 py-2 text-[14px]"
                />
              </label>
              {(visibleSavedKnowledge.length > 0 || pendingKnowledge.length > 0) && (
                <ul className="space-y-2">
                  {visibleSavedKnowledge.map((item) => (
                    <li
                      key={`saved-${item.id}`}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[#353B45] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] text-[#E6E9EF]">{item.filename}</p>
                        <p className="text-[12px] text-[#A2AAB7]">{formatFileSize(item.size_bytes)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemovedKnowledgeIds((current) => [...current, item.id])}
                        className="forge-focus shrink-0 cursor-pointer rounded-[8px] border border-[#353B45] px-3 py-1.5 text-[12px] text-[#A2AAB7] hover:border-[#4E5664] hover:text-white"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                  {pendingKnowledge.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[#353B45] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] text-[#E6E9EF]">{item.file.name}</p>
                        <p className="text-[12px] text-[#A2AAB7]">{formatFileSize(item.file.size)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingKnowledge((current) => current.filter((fileItem) => fileItem.key !== item.key))
                        }
                        className="forge-focus shrink-0 cursor-pointer rounded-[8px] border border-[#353B45] px-3 py-1.5 text-[12px] text-[#A2AAB7] hover:border-[#4E5664] hover:text-white"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {/* Look fields */}
          {step === 2 && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="forge-field w-full rounded-[8px] px-3 py-2 text-[14px]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-[#A2AAB7]">Theme color</span>
                <input
                  type="color"
                  value={themeColor}
                  onChange={(event) => setThemeColor(event.target.value.toUpperCase())}
                  className="forge-field h-11 w-full cursor-pointer rounded-[8px] px-2"
                />
              </label>
            </>
          )}

          {/* Chat preview */}
          {step === 3 && (
            <div className="flex h-[420px] flex-col overflow-hidden rounded-[16px] border border-[#353B45] bg-[#090A0C]">
              <header className="flex items-center gap-3 border-b border-[#353B45] px-4 py-3">
                {shownImage ? (
                  <img src={shownImage} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold"
                    style={{ backgroundColor: themeColor, color: getContrastingInk(themeColor) }}
                  >
                    {(name.trim() || "A").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="font-display truncate text-[16px] font-bold tracking-[-0.02em]">
                    {name.trim() || "Untitled agent"}
                  </h2>
                  <p className="truncate text-[12px] text-[#A2AAB7]">
                    {persona} · {tone} · {responseLength}
                  </p>
                </div>
              </header>
              <div className="flex-1 overflow-y-auto px-4 py-4">
                <div className="mr-8 rounded-[12px] bg-[#14181E] px-3 py-2 text-[14px] leading-relaxed text-[#E6E9EF]">
                  {identityReady ? (
                    <ChatMarkdown text={`Hi, I'm ${name.trim()}. ${description.trim()}`} />
                  ) : (
                    "Name and description are required."
                  )}
                </div>
              </div>
              <div className="flex gap-2 border-t border-[#353B45] p-3">
                <input
                  disabled
                  placeholder={`Message ${name.trim() || "agent"}`}
                  className="forge-field h-11 min-w-0 flex-1 rounded-[8px] px-3 text-[14px]"
                />
                <span
                  className="inline-flex h-11 items-center rounded-[8px] px-4 text-[14px] font-semibold"
                  style={{ backgroundColor: themeColor, color: getContrastingInk(themeColor) }}
                >
                  Send
                </span>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-rose-400">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  setError("")
                  setStep((current) => current - 1)
                }}
                className="forge-focus h-11 flex-1 cursor-pointer rounded-[8px] border border-[#353B45] text-[14px] font-semibold hover:border-[#4E5664]"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className="forge-btn-primary forge-focus h-11 flex-1 cursor-pointer rounded-[8px] text-[14px] font-semibold"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !identityReady}
                className="forge-btn-primary forge-focus h-11 flex-1 cursor-pointer rounded-[8px] text-[14px] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Please wait" : "Confirm"}
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  )
}
