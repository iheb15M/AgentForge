import { AppConfigService } from '../../../config/app-config.service.js';
import { loadEnv } from '../../../config/env.js';
import { LlmService } from './llm.service.js';

describe('LlmService', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function service(): LlmService {
    return new LlmService(new AppConfigService());
  }

  it('builds chat and embedding clients from the configured model servers', () => {
    const llm = service();
    expect(llm.chatModel).toBeTruthy();
    expect(llm.embeddingModel).toBeTruthy();
    expect(llm.createChatClient().baseURL).toMatch(/\/v1$/);
    expect(llm.createEmbeddingClient().baseURL).toMatch(/\/v1$/);
  });

  it('reports healthy model servers', async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = input instanceof Request ? input.url : String(input);
      expect(url.endsWith('/health')).toBe(true);
      return new Response(null, { status: 200 });
    }) as typeof fetch;

    await expect(service().checkHealth()).resolves.toEqual({ chat: true, embedding: true });
  });

  it('reports an unreachable chat server as unhealthy', async () => {
    const chatHealthUrl = `${loadEnv().vllmBaseUrl.replace(/\/$/, '')}/health`;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === chatHealthUrl) {
        throw new Error('connect failed');
      }
      return new Response(null, { status: 200 });
    }) as typeof fetch;

    await expect(service().checkChatHealth()).resolves.toBe(false);
  });
});
