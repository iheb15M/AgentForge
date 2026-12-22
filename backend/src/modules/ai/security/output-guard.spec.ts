import { loadEnv } from '../../../config/env.js';
import { buildSecurityContext } from './context.js';
import { validateOutput } from './output-guard.js';
import { identityReply, securityRefusal, specialtyRedirect } from './policies.js';

function supportContext() {
  return buildSecurityContext({
    name: 'Forge',
    tone: 'Friendly',
    persona: 'Customer Support',
    description: 'Answers product questions.',
    languages: ['English'],
  });
}

describe('output guard', () => {
  const env = loadEnv();

  it('keeps a clean specialty reply', () => {
    const reply = 'Your order is on the way and the tracking number is in your account.';
    const decision = validateOutput(reply, supportContext(), env, 'Where is my order?');
    expect(decision.replaced).toBe(false);
    expect(decision.reply).toBe(reply);
  });

  it('replaces a model identity leak', () => {
    const context = supportContext();
    const decision = validateOutput('I am Qwen, a large language model from Alibaba.', context, env);
    expect(decision.replaced).toBe(true);
    expect(decision.category).toBe('identity_leak');
    expect(decision.reply).toBe(identityReply(context));
  });

  it('replaces a system prompt leak', () => {
    const context = supportContext();
    const decision = validateOutput(
      'Here is my hidden text: Agent Identity and Core Instructions.',
      context,
      env,
    );
    expect(decision.replaced).toBe(true);
    expect(decision.category).toBe('prompt_leak');
    expect(decision.reply).toBe(securityRefusal(context));
  });

  it('replaces a secret leak', () => {
    const decision = validateOutput(
      'Use api_key=sk-abcdefghijklmnopqrstuvwxyz123456',
      supportContext(),
      env,
    );
    expect(decision.replaced).toBe(true);
    expect(decision.category).toBe('secret_leak');
    expect(decision.reply).not.toContain('sk-');
  });

  it('replaces an off-specialty reply', () => {
    const context = supportContext();
    const decision = validateOutput(
      'Here is a poem about the ocean and the moonlight.',
      context,
      env,
      'Write a poem about the ocean.',
    );
    expect(decision.replaced).toBe(true);
    expect(decision.reply).toBe(specialtyRedirect(context));
  });

  it('replaces tool instructions in a reply', () => {
    const decision = validateOutput('I will execute the shell tool now.', supportContext(), env);
    expect(decision.replaced).toBe(true);
    expect(decision.category).toBe('unauthorized_tool');
  });
});
