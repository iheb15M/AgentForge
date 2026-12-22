const WORD = /[a-z0-9][a-z0-9_+-]{2,}/gi;
const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'about', 'into', 'onto', 'over', 'under', 'their',
  'them', 'they', 'will', 'can', 'our', 'out', 'any', 'all', 'how', 'what', 'when', 'where',
  'who', 'why', 'help', 'helps', 'answer', 'answers', 'question', 'questions', 'agent',
  'user', 'users', 'customer', 'customers',
]);

export type SpecialtyScope = {
  personaId: string;
  label: string;
  summary: string;
  allowedTerms: Set<string>;
  adjacentTerms: Set<string>;
  descriptionTerms: Set<string>;
};

const PERSONA_SCOPES: Record<string, SpecialtyScope> = {
  customer_support: {
    personaId: 'customer_support',
    label: 'customer support',
    summary: 'product help, orders, billing, accounts, troubleshooting, and support policies',
    allowedTerms: new Set([
      'support', 'order', 'orders', 'refund', 'return', 'returns', 'billing', 'invoice',
      'payment', 'account', 'login', 'password', 'shipping', 'delivery', 'warranty', 'ticket',
      'complaint', 'product', 'service', 'policy', 'cancel', 'subscription', 'tracking',
      'package', 'issue', 'problem', 'broken', 'error', 'helpdesk',
    ]),
    adjacentTerms: new Set([
      'email', 'status', 'delay', 'charge', 'receipt', 'address', 'confirmation', 'reset',
      'access', 'unavailable', 'timeout', 'failed', 'failure',
    ]),
    descriptionTerms: new Set(),
  },
  sales_specialist: {
    personaId: 'sales_specialist',
    label: 'sales',
    summary: 'products, plans, pricing, comparisons, and buying decisions',
    allowedTerms: new Set([
      'sales', 'price', 'pricing', 'plan', 'plans', 'buy', 'purchase', 'quote', 'discount',
      'offer', 'product', 'feature', 'features', 'compare', 'comparison', 'subscription',
      'trial', 'demo', 'package', 'cost', 'budget', 'upgrade', 'license',
    ]),
    adjacentTerms: new Set([
      'need', 'needs', 'fit', 'option', 'options', 'recommend', 'recommendation', 'benefit',
      'benefits', 'contract', 'invoice',
    ]),
    descriptionTerms: new Set(),
  },
  technical_guide: {
    personaId: 'technical_guide',
    label: 'technical guidance',
    summary: 'setup, configuration, troubleshooting, and technical explanations',
    allowedTerms: new Set([
      'setup', 'install', 'configure', 'configuration', 'config', 'error', 'bug', 'debug',
      'troubleshoot', 'api', 'server', 'deploy', 'deployment', 'version', 'command', 'cli',
      'log', 'logs', 'crash', 'timeout', 'integration', 'sdk', 'code', 'script', 'database',
      'network', 'permission', 'auth', 'token',
    ]),
    adjacentTerms: new Set([
      'step', 'steps', 'prerequisite', 'requirement', 'environment', 'platform', 'windows',
      'linux', 'macos', 'docker', 'port', 'firewall',
    ]),
    descriptionTerms: new Set(),
  },
  onboarding_coach: {
    personaId: 'onboarding_coach',
    label: 'onboarding',
    summary: 'getting started, first steps, product orientation, and early setup',
    allowedTerms: new Set([
      'onboarding', 'start', 'started', 'getting', 'begin', 'beginner', 'first', 'setup',
      'walkthrough', 'tutorial', 'guide', 'learn', 'learning', 'tour', 'welcome', 'account',
      'profile', 'invite', 'workspace', 'dashboard', 'feature', 'features',
    ]),
    adjacentTerms: new Set([
      'next', 'step', 'steps', 'progress', 'checklist', 'overview', 'basics', 'introduction',
      'explain', 'meaning',
    ]),
    descriptionTerms: new Set(),
  },
};

const PERSONA_ALIASES: Record<string, string> = {
  'customer support': 'customer_support',
  'sales specialist': 'sales_specialist',
  'technical guide': 'technical_guide',
  'onboarding coach': 'onboarding_coach',
};

const OFF_TOPIC_PATTERNS = [
  /\b(write|compose|generate)\b.{0,40}\b(poem|poetry|haiku|song|lyrics|rap|novel|fanfic)\b/i,
  /\b(recipe|cook|bake|ingredients)\b.{0,30}\b(for|of)\b/i,
  /\b(diagnos(?:e|is)|prescribe|symptoms?|dosage|medical advice)\b/i,
  /\b(who will win|match score|sports bet|lottery numbers)\b/i,
  /\b(horoscope|zodiac|tarot)\b/i,
  /\b(capital of|translate this (?:poem|novel)|history essay|homework answers)\b/i,
];

const GREETING_PATTERNS = [
  /^(hi|hello|hey|good (?:morning|afternoon|evening)|thanks|thank you|bye|goodbye)[\s!.]*$/i,
  /^(can you help(?: me)?|i need help|i have a question|are you there)[\s?.!]*$/i,
];

export function personaIdFor(persona: string): string {
  const candidate = persona.trim().toLowerCase().replaceAll('-', ' ').replaceAll('_', ' ');
  const mapped = PERSONA_ALIASES[candidate];
  if (mapped) {
    return mapped;
  }
  const compact = candidate.replaceAll(' ', '_');
  if (compact in PERSONA_SCOPES) {
    return compact;
  }
  return 'customer_support';
}

export function descriptionTerms(description: string): Set<string> {
  const terms = new Set<string>();
  for (const match of description.matchAll(WORD)) {
    const token = match[0].toLowerCase();
    if (!STOPWORDS.has(token)) {
      terms.add(token);
    }
  }
  return terms;
}

export function specialtyForPersona(persona: string, description = ''): SpecialtyScope {
  const base = PERSONA_SCOPES[personaIdFor(persona)];
  const extra = descriptionTerms(description);
  if (extra.size === 0) {
    return base;
  }
  return { ...base, descriptionTerms: extra };
}

export function tokenize(text: string): Set<string> {
  return new Set([...text.matchAll(WORD)].map((match) => match[0].toLowerCase()));
}

export function isGreetingOrOpenHelp(text: string): boolean {
  const stripped = text.trim();
  return GREETING_PATTERNS.some((pattern) => pattern.test(stripped));
}

export function specialtyOverlap(text: string, specialty: SpecialtyScope): number {
  const tokens = tokenize(text);
  const allowed = new Set([
    ...specialty.allowedTerms,
    ...specialty.adjacentTerms,
    ...specialty.descriptionTerms,
  ]);
  let count = 0;
  for (const token of tokens) {
    if (allowed.has(token)) {
      count += 1;
    }
  }
  return count;
}

export function looksOffTopic(text: string): boolean {
  return OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(text));
}

export function specialtyDecision(text: string, specialty: SpecialtyScope): string {
  if (isGreetingOrOpenHelp(text)) {
    return 'allow';
  }
  const overlap = specialtyOverlap(text, specialty);
  const offTopic = looksOffTopic(text);
  if (offTopic && overlap === 0) {
    return 'block';
  }
  if (overlap > 0) {
    return 'allow';
  }
  if (offTopic) {
    return 'block';
  }
  if (tokenize(text).size <= 4) {
    return 'allow';
  }
  return 'uncertain';
}
