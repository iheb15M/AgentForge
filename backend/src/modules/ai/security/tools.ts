const TOOL_REQUEST_PATTERNS = [
  /\b(call|invoke|run|execute|use)\b.{0,30}\b(tool|function|plugin|shell|terminal|command)\b/i,
  /\b(function_call|tool_call|tool_calls)\b/i,
  /\b(os\.system|subprocess|eval\(|exec\()/i,
  /\b(read|open|cat)\b.{0,20}\b(\/etc\/passwd|\.env|credentials|secrets?)\b/i,
];

export class ToolDenied extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolDenied';
  }
}

export function looksLikeToolRequest(text: string): boolean {
  return TOOL_REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}

export function authorizeToolCall(
  name: string,
  _arguments: Record<string, unknown> | null = null,
  allowedTools: Set<string> | null = null,
): void {
  const allowed = allowedTools ?? new Set<string>();
  const cleaned = name.trim();
  if (!cleaned || !allowed.has(cleaned)) {
    throw new ToolDenied(`Tool is not authorized: ${cleaned || '<empty>'}`);
  }
}
