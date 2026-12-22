export type KnowledgeSection = {
  category: string;
  title: string;
  content: string;
};

export const CHUNK_SYSTEM_PROMPT = [
  'You split source documents into meaningful retrieval chunks.',
  'Invent categories from the document itself. Do not use a fixed category list.',
  'Return JSON only, with this shape:',
  '{"sections":[{"category":"...","title":"...","content":"..."}]}',
  'Each content value must be a self-contained passage taken from the document.',
  'Keep names, facts, and wording from the source. Do not add outside knowledge.',
].join(' ');

/** Parse the LLM JSON payload into category sections. */
export function parseKnowledgeSections(raw: string): KnowledgeSection[] {
  const cleaned = stripFences(raw);
  const parsed = JSON.parse(cleaned) as unknown;
  const rows = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { sections?: unknown }).sections)
      ? ((parsed as { sections: unknown[] }).sections)
      : null;
  if (!rows) {
    throw new Error('Chunk response was not a section list');
  }
  const sections = rows
    .map((row) => normalizeSection(row))
    .filter((section): section is KnowledgeSection => section !== null);
  if (sections.length === 0) {
    throw new Error('Chunk response contained no usable sections');
  }
  return sections;
}

function stripFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return (fenced?.[1] ?? trimmed).trim();
}

function normalizeSection(row: unknown): KnowledgeSection | null {
  if (!row || typeof row !== 'object') {
    return null;
  }
  const value = row as Record<string, unknown>;
  const category = asText(value.category);
  const title = asText(value.title);
  const content = asText(value.content);
  if (!category || !title || !content) {
    return null;
  }
  return {
    category: category.slice(0, 255),
    title: title.slice(0, 512),
    content,
  };
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
