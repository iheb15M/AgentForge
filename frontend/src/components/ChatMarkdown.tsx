/** Render chat text, compiling markdown when the message contains it. */
import { Fragment, type ReactNode } from "react"

const MARKDOWN_HINT =
  /(^|\n)\s{0,3}(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```|(-{3,}|\*{3,}|_{3,})\s*$)|(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\([^)]+\))/

/** True when the text looks like markdown rather than plain chat. */
function hasMarkdown(text: string): boolean {
  return MARKDOWN_HINT.test(text)
}

/** Allow only safe link targets from compiled markdown. */
function safeHref(href: string): string | null {
  const trimmed = href.trim()
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed
  return null
}

/** True when a line starts a markdown block. */
function isBlockStart(line: string): boolean {
  return (
    line.startsWith("```") ||
    /^\s{0,3}#{1,6}\s/.test(line) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    /^\s{0,3}>\s?/.test(line) ||
    /^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/.test(line)
  )
}

/** Compile inline markdown into React nodes. */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let index = 0
  let buffer = ""
  let nodeId = 0

  const flush = () => {
    if (!buffer) return
    nodes.push(buffer)
    buffer = ""
  }

  const nextKey = () => `${keyPrefix}-${nodeId++}`

  while (index < text.length) {
    if (text[index] === "`") {
      const end = text.indexOf("`", index + 1)
      if (end !== -1) {
        flush()
        nodes.push(
          <code key={nextKey()} className="chat-md-code">
            {text.slice(index + 1, end)}
          </code>,
        )
        index = end + 1
        continue
      }
    }

    if (text[index] === "[") {
      const match = text.slice(index).match(/^\[([^\]]+)\]\(([^)]+)\)/)
      if (match) {
        flush()
        const href = safeHref(match[2])
        if (href) {
          nodes.push(
            <a
              key={nextKey()}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="chat-md-link"
            >
              {renderInline(match[1], nextKey())}
            </a>,
          )
        } else {
          nodes.push(match[0])
        }
        index += match[0].length
        continue
      }
    }

    const boldMarker = text.startsWith("**", index) ? "**" : text.startsWith("__", index) ? "__" : null
    if (boldMarker) {
      const end = text.indexOf(boldMarker, index + 2)
      if (end !== -1) {
        flush()
        nodes.push(
          <strong key={nextKey()}>{renderInline(text.slice(index + 2, end), nextKey())}</strong>,
        )
        index = end + 2
        continue
      }
    }

    const italicMarker = text[index] === "*" || text[index] === "_" ? text[index] : null
    if (italicMarker && text[index + 1] !== italicMarker) {
      const end = text.indexOf(italicMarker, index + 1)
      if (end !== -1 && text[end + 1] !== italicMarker) {
        flush()
        nodes.push(<em key={nextKey()}>{renderInline(text.slice(index + 1, end), nextKey())}</em>)
        index = end + 1
        continue
      }
    }

    buffer += text[index]
    index += 1
  }

  flush()
  return nodes
}

/** Compile markdown blocks into React nodes. */
function renderBlocks(source: string): ReactNode[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  const blocks: ReactNode[] = []
  let index = 0
  let blockId = 0
  const nextKey = () => `md-${blockId++}`

  while (index < lines.length) {
    const line = lines[index]

    if (line.startsWith("```")) {
      const body: string[] = []
      index += 1
      while (index < lines.length && !lines[index].startsWith("```")) {
        body.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push(
        <pre key={nextKey()} className="chat-md-pre">
          <code>{body.join("\n")}</code>
        </pre>,
      )
      continue
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*)$/)
    if (heading) {
      const level = Math.min(heading[1].length, 3)
      const Tag = (`h${level}` as "h1" | "h2" | "h3")
      blocks.push(
        <Tag key={nextKey()} className="chat-md-heading">
          {renderInline(heading[2], nextKey())}
        </Tag>,
      )
      index += 1
      continue
    }

    if (/^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push(<hr key={nextKey()} className="chat-md-hr" />)
      index += 1
      continue
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: ReactNode[] = []
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        const item = lines[index].replace(/^\s*[-*+]\s+/, "")
        items.push(<li key={`${nextKey()}-li`}>{renderInline(item, nextKey())}</li>)
        index += 1
      }
      blocks.push(
        <ul key={nextKey()} className="chat-md-list">
          {items}
        </ul>,
      )
      continue
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: ReactNode[] = []
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        const item = lines[index].replace(/^\s*\d+\.\s+/, "")
        items.push(<li key={`${nextKey()}-li`}>{renderInline(item, nextKey())}</li>)
        index += 1
      }
      blocks.push(
        <ol key={nextKey()} className="chat-md-list chat-md-list-ordered">
          {items}
        </ol>,
      )
      continue
    }

    if (/^\s{0,3}>\s?/.test(line)) {
      const quote: string[] = []
      while (index < lines.length && /^\s{0,3}>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s{0,3}>\s?/, ""))
        index += 1
      }
      blocks.push(
        <blockquote key={nextKey()} className="chat-md-quote">
          {renderInline(quote.join(" "), nextKey())}
        </blockquote>,
      )
      continue
    }

    if (line.trim() === "") {
      index += 1
      continue
    }

    const paragraph: string[] = []
    while (index < lines.length && lines[index].trim() !== "" && !isBlockStart(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push(
      <p key={nextKey()} className="chat-md-p">
        {paragraph.map((part, partIndex) => (
          <Fragment key={`${nextKey()}-p-${partIndex}`}>
            {partIndex > 0 ? <br /> : null}
            {renderInline(part, nextKey())}
          </Fragment>
        ))}
      </p>,
    )
  }

  return blocks
}

/** Show plain chat text, or compiled markdown when the message contains it. */
export function ChatMarkdown({ text }: { text: string }) {
  if (!hasMarkdown(text)) {
    return <span className="whitespace-pre-wrap">{text}</span>
  }
  return <div className="chat-md">{renderBlocks(text)}</div>
}
