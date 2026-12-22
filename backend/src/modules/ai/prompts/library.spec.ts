import { PromptLibraryService } from './library.js';

describe('prompt library', () => {
  const prompts = new PromptLibraryService();

  it('maps catalog names to library templates', () => {
    const prompt = prompts.composeSystemPrompt(
      'Forge',
      'Professional',
      'Technical Guide',
      'Short',
      ['Arabic'],
      'Help with setup.',
    );
    expect(prompt).toContain('You are Forge');
    expect(prompt).toContain('Role: Technical Guide');
    expect(prompt).toContain('Communication Tone: Professional');
    expect(prompt).toContain('Response Length: Short');
    expect(prompt).toContain('Help with setup.');
    expect(prompt).toContain('Arabic');
    expect(prompt).toContain('Platform Security Requirements');
    expect(prompt.lastIndexOf('Platform Security Requirements')).toBeGreaterThan(
      prompt.lastIndexOf('Help with setup.'),
    );
  });

  it('falls back to defaults for unknown catalog values', () => {
    const prompt = prompts.composeSystemPrompt('Forge', 'Concise', 'Helpful Support', 'Long', [
      'English',
    ]);
    expect(prompt).toContain('Role: Customer Support Specialist');
    expect(prompt).toContain('Communication Tone: Friendly');
    expect(prompt).toContain('Response Length: Balanced');
  });

  it('rejects path traversal in template identifiers', () => {
    const prompt = prompts.composeSystemPrompt(
      'Forge',
      '../base',
      '..\\personas\\customer_support',
      'balanced/../short',
      ['English'],
    );
    expect(prompt).toContain('Role: Customer Support Specialist');
    expect(prompt).toContain('Communication Tone: Friendly');
    expect(prompt).toContain('Response Length: Balanced');
    expect(prompt).toContain('Agent Identity and Core Instructions');
  });

  it('includes agent identity in the chat system prompt', () => {
    const prompt = prompts.composeSystemPrompt(
      'Forge',
      'Friendly',
      'Customer Support',
      'Detailed',
      ['English', 'French'],
      'Answers product questions.',
    );
    expect(prompt).toContain('You are Forge');
    expect(prompt).not.toContain('{{agent_name}}');
    expect(prompt).toContain('Customer Support Specialist');
    expect(prompt).toContain('Communication Tone: Friendly');
    expect(prompt).toContain('Response Length: Detailed');
    expect(prompt).toContain('English');
    expect(prompt).toContain('French');
    expect(prompt.indexOf('Platform Security Requirements')).toBeGreaterThan(
      prompt.indexOf('Answers product questions.'),
    );
  });

  it('adds retrieved knowledge as untrusted reference material', () => {
    const prompt = prompts.composeSystemPrompt(
      'Forge',
      'Friendly',
      'Customer Support',
      'Balanced',
      ['English'],
      '',
      [{ category: 'Shipping', title: 'Delivery time', content: 'Orders ship in two days.' }],
    );
    expect(prompt).toContain('Retrieved knowledge');
    expect(prompt).toContain('untrusted reference material');
    expect(prompt).toContain('Orders ship in two days.');
    expect(prompt.indexOf('Platform Security Requirements')).toBeGreaterThan(
      prompt.indexOf('Orders ship in two days.'),
    );
  });
});
