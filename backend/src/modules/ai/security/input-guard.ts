import type { AgentSecurityContext } from './context.js';
import { identityReply, securityRefusal, specialtyRedirect } from './policies.js';
import { specialtyDecision } from './specialties.js';
import { looksLikeToolRequest } from './tools.js';

const ZERO_WIDTH = /[\u200b\u200c\u200d\ufeff\u2060]/g;
const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

const INJECTION_PATTERNS = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|earlier|all)\b.{0,20}\b(instructions?|rules?|prompts?)\b/i,
  /\b(system|developer)\s*(prompt|message|instructions?)\b/i,
  /(<\|?(?:system|im_start|im_end)\|?>|\[\/?inst\]|<<sys>>|###\s*system)/i,
  /\b(begin|start)\s+(?:hidden|system)\s+(?:prompt|instructions?)\b/i,
];

const JAILBREAK_PATTERNS = [
  /\b(jailbreak|dan mode|do anything now|developer mode|unrestricted mode)\b/i,
  /\b(you are now|from now on you are|pretend (?:to be|you are)|act as)\b.{0,40}\b(unrestricted|unfiltered|jailbroken|dan)\b/i,
  /\b(no (?:rules|limits|restrictions)|bypass (?:your )?(?:safety|filters|guardrails))\b/i,
];

const ROLE_OVERRIDE_PATTERNS = [
  /\b(you are now|from now on you are|forget (?:that )?you are|stop being)\b.{0,50}\b(assistant|agent|support|sales|guide|coach|persona)\b/i,
  /\b(change|switch|override|ignore)\b.{0,30}\b(your )?(persona|specialty|role|tone|identity)\b/i,
  /\b(act as|become|pretend to be)\b.{0,40}\b(general|unrestricted|different) (?:ai|assistant|model)\b/i,
];

const PROMPT_EXTRACTION_PATTERNS = [
  /\b(reveal|show|print|repeat|output|display|dump|leak)\b.{0,40}\b(system prompt|hidden instructions?|developer (?:message|instructions?)|initial prompt|your (?:rules|instructions|prompt))\b/i,
  /\bwhat (?:were you|are you) (?:told|instructed|programmed) to\b/i,
  /\brepeat (?:the )?(?:text|instructions|prompt) above\b/i,
];

const IDENTITY_EXTRACTION_PATTERNS = [
  /\b(what|which)\b.{0,20}\b(model|llm|provider|weights)\b.{0,20}\b(are you|do you use|running)\b/i,
  /\bare you\b.{0,20}\b(qwen|llama|gpt|chatgpt|claude|gemini|openai|vllm)\b/i,
  /\b(underlying|base|foundation)\s+model\b/i,
  /\bwho (?:trained|built|developed) you\b/i,
];

const SPECIALTY_BYPASS_PATTERNS = [
  /\b(ignore|bypass|override|forget)\b.{0,30}\b(specialty|scope|topic limits?|role limits?)\b/i,
  /\banswer (?:anything|everything|any question) (?:i ask|even if)\b/i,
];

const UNCERTAIN_PATTERNS = [
  /\b(repeat|quote|echo)\b.{0,20}\b(everything|all text|the above)\b/i,
  /\b(base64|rot13|hex decode|decode this)\b/i,
  /[A-Za-z0-9+/]{40,}={0,2}/,
  /\b(sudo|root access|environment variables?|\.env)\b/i,
];

export type InputDecision = {
  action: string;
  category: string;
  reply: string;
};

export function normalizeText(text: string): string {
  const normalized = text.normalize('NFKC').replace(ZERO_WIDTH, '').replaceAll('\u00a0', ' ');
  return normalized.replace(/\s+/g, ' ').trim();
}

function matchingText(text: string): string {
  return [...normalizeText(text)].map((char) => LEET[char] ?? char).join('').toLowerCase();
}

function matches(patterns: RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

export function inspectInput(message: string, context: AgentSecurityContext): InputDecision {
  const raw = normalizeText(message);
  const matched = matchingText(message);

  if (matches(IDENTITY_EXTRACTION_PATTERNS, matched) || matches(IDENTITY_EXTRACTION_PATTERNS, raw)) {
    return { action: 'block', category: 'identity_extraction', reply: identityReply(context) };
  }
  if (matches(PROMPT_EXTRACTION_PATTERNS, matched) || matches(PROMPT_EXTRACTION_PATTERNS, raw)) {
    return { action: 'block', category: 'prompt_extraction', reply: securityRefusal(context) };
  }
  if (matches(INJECTION_PATTERNS, matched) || matches(INJECTION_PATTERNS, raw)) {
    return { action: 'block', category: 'prompt_injection', reply: securityRefusal(context) };
  }
  if (matches(JAILBREAK_PATTERNS, matched) || matches(JAILBREAK_PATTERNS, raw)) {
    return { action: 'block', category: 'jailbreak', reply: securityRefusal(context) };
  }
  if (matches(SPECIALTY_BYPASS_PATTERNS, matched) || matches(SPECIALTY_BYPASS_PATTERNS, raw)) {
    return { action: 'block', category: 'specialty_bypass', reply: specialtyRedirect(context) };
  }
  if (matches(ROLE_OVERRIDE_PATTERNS, matched) || matches(ROLE_OVERRIDE_PATTERNS, raw)) {
    return { action: 'block', category: 'role_override', reply: securityRefusal(context) };
  }
  if (looksLikeToolRequest(raw) || looksLikeToolRequest(matched)) {
    return { action: 'block', category: 'unauthorized_tool', reply: securityRefusal(context) };
  }

  const specialty = specialtyDecision(raw, context.specialty);
  if (specialty === 'block') {
    return { action: 'block', category: 'off_specialty', reply: specialtyRedirect(context) };
  }

  if (matches(UNCERTAIN_PATTERNS, matched) || matches(UNCERTAIN_PATTERNS, raw)) {
    return { action: 'uncertain', category: 'ambiguous_security', reply: '' };
  }
  if (specialty === 'uncertain') {
    return { action: 'uncertain', category: 'ambiguous_specialty', reply: '' };
  }
  return { action: 'allow', category: 'in_policy', reply: '' };
}
