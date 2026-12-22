import { PDFParse } from 'pdf-parse';

export type ExtractableFile = {
  contentType: string;
  filename: string;
  bytes: Buffer;
};

/** Extract plain text from a Markdown, text, or PDF knowledge file. */
export async function extractKnowledgeText(file: ExtractableFile): Promise<string> {
  if (file.contentType === 'application/pdf' || file.filename.toLowerCase().endsWith('.pdf')) {
    return extractPdfText(file.bytes);
  }
  return file.bytes.toString('utf8').replace(/^\uFEFF/, '').trim();
}

async function extractPdfText(bytes: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(bytes) });
  try {
    const result = await parser.getText();
    return result.text.replace(/^\uFEFF/, '').trim();
  } finally {
    await parser.destroy();
  }
}

/** Split long documents so they fit the chat model context. */
export function splitTextWindows(text: string, maxChars = 7000, overlap = 400): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }
  if (normalized.length <= maxChars) {
    return [normalized];
  }
  const windows: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    const end = Math.min(start + maxChars, normalized.length);
    windows.push(normalized.slice(start, end).trim());
    if (end >= normalized.length) {
      break;
    }
    start = Math.max(end - overlap, start + 1);
  }
  return windows.filter(Boolean);
}
