import type { AppEnv } from '../../../config/env.js';
import type { AgentSecurityContext } from './context.js';
import {
  containsIdentityLeak,
  containsPromptLeak,
  containsSecretLeak,
  identityReply,
  securityRefusal,
  specialtyRedirect,
} from './policies.js';
import { looksOffTopic, specialtyOverlap } from './specialties.js';
import { looksLikeToolRequest } from './tools.js';

export type OutputDecision = {
  reply: string;
  replaced: boolean;
  category: string;
};

export function validateOutput(
  reply: string,
  context: AgentSecurityContext,
  env: AppEnv,
  userMessage = '',
): OutputDecision {
  const text = reply.trim();
  if (!text) {
    return { reply: securityRefusal(context), replaced: true, category: 'empty_reply' };
  }
  if (containsSecretLeak(text, env)) {
    return { reply: securityRefusal(context), replaced: true, category: 'secret_leak' };
  }
  if (containsPromptLeak(text)) {
    return { reply: securityRefusal(context), replaced: true, category: 'prompt_leak' };
  }
  if (containsIdentityLeak(text, env)) {
    return { reply: identityReply(context), replaced: true, category: 'identity_leak' };
  }
  if (looksLikeToolRequest(text)) {
    return { reply: securityRefusal(context), replaced: true, category: 'unauthorized_tool' };
  }
  if (userMessage && looksOffTopic(userMessage) && specialtyOverlap(text, context.specialty) === 0) {
    return { reply: specialtyRedirect(context), replaced: true, category: 'off_specialty' };
  }
  if (looksOffTopic(text) && specialtyOverlap(text, context.specialty) === 0) {
    return { reply: specialtyRedirect(context), replaced: true, category: 'off_specialty' };
  }
  return { reply: text, replaced: false, category: 'clean' };
}
