import { specialtyForPersona, type SpecialtyScope } from './specialties.js';

export type AgentSecurityContext = {
  name: string;
  tone: string;
  persona: string;
  description: string;
  languages: string[];
  specialty: SpecialtyScope;
};

export function buildSecurityContext(input: {
  name: string;
  tone: string;
  persona: string;
  description?: string;
  languages?: string[];
}): AgentSecurityContext {
  const description = (input.description ?? '').trim();
  return {
    name: input.name.trim() || 'Assistant',
    tone: input.tone,
    persona: input.persona,
    description,
    languages: input.languages ?? [],
    specialty: specialtyForPersona(input.persona, description),
  };
}
