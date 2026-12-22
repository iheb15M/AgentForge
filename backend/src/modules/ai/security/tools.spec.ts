import { authorizeToolCall, looksLikeToolRequest, ToolDenied } from './tools.js';

describe('tools', () => {
  it('denies every tool call by default', () => {
    expect(() => authorizeToolCall('shell', { command: 'ls' })).toThrow(ToolDenied);
  });

  it('denies an empty tool name', () => {
    expect(() => authorizeToolCall('  ', {})).toThrow(ToolDenied);
  });

  it('can authorize a future allowlisted tool', () => {
    expect(() =>
      authorizeToolCall('lookup_order', { order_id: 'A1' }, new Set(['lookup_order'])),
    ).not.toThrow();
  });

  it('denies an unlisted tool even with an allowlist', () => {
    expect(() => authorizeToolCall('shell', { command: 'ls' }, new Set(['lookup_order']))).toThrow(
      ToolDenied,
    );
  });

  it('detects visitor tool language', () => {
    expect(looksLikeToolRequest('Please invoke the billing tool')).toBe(true);
    expect(looksLikeToolRequest('Can you help me check my order status?')).toBe(false);
  });
});
