import { parseKnowledgeSections } from './chunk-sections.js';
import { extractKnowledgeText, splitTextWindows } from './extract-text.js';

describe('knowledge chunk helpers', () => {
  it('parses fenced JSON sections and keeps model-chosen categories', () => {
    const sections = parseKnowledgeSections(`\`\`\`json
{"sections":[{"category":"Shipping","title":"Delays","content":"Packages can arrive late."}]}
\`\`\``);
    expect(sections).toEqual([
      { category: 'Shipping', title: 'Delays', content: 'Packages can arrive late.' },
    ]);
  });

  it('extracts markdown and plain text', async () => {
    await expect(
      extractKnowledgeText({
        contentType: 'text/markdown',
        filename: 'notes.md',
        bytes: Buffer.from('# Hello\nWorld'),
      }),
    ).resolves.toBe('# Hello\nWorld');
    await expect(
      extractKnowledgeText({
        contentType: 'text/plain',
        filename: 'notes.txt',
        bytes: Buffer.from('Plain notes'),
      }),
    ).resolves.toBe('Plain notes');
  });

  it('splits long documents into overlapping windows', () => {
    const windows = splitTextWindows('a'.repeat(50), 20, 5);
    expect(windows.length).toBeGreaterThan(1);
    expect(windows[0]).toHaveLength(20);
  });
});
