import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { AppConfigService } from '../../../config/app-config.service.js';

export type LlmHealth = {
  chat: boolean;
  embedding: boolean;
};

const HEALTH_TIMEOUT_MS = 5_000;

@Injectable()
export class LlmService {
  constructor(private readonly config: AppConfigService) {}

  get chatModel(): string {
    return this.config.values.vllmModel;
  }

  get embeddingModel(): string {
    return this.config.values.vllmEmbeddingModel;
  }

  createChatClient(timeoutMs = 60_000): OpenAI {
    const env = this.config.values;
    return new OpenAI({
      baseURL: this.openaiBaseUrl(env.vllmBaseUrl),
      apiKey: env.vllmApiKey,
      timeout: timeoutMs,
    });
  }

  createEmbeddingClient(timeoutMs = 60_000): OpenAI {
    const env = this.config.values;
    return new OpenAI({
      baseURL: this.openaiBaseUrl(env.vllmEmbeddingBaseUrl),
      apiKey: env.vllmApiKey,
      timeout: timeoutMs,
    });
  }

  async checkChatHealth(): Promise<boolean> {
    return this.probe(this.config.values.vllmBaseUrl);
  }

  async checkEmbeddingHealth(): Promise<boolean> {
    return this.probe(this.config.values.vllmEmbeddingBaseUrl);
  }

  async checkHealth(): Promise<LlmHealth> {
    const [chat, embedding] = await Promise.all([
      this.checkChatHealth(),
      this.checkEmbeddingHealth(),
    ]);
    return { chat, embedding };
  }

  async completeChunking(systemPrompt: string, documentText: string): Promise<string> {
    const client = this.createChatClient(120_000);
    const stream = await client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: documentText },
      ],
      stream: true,
      ...({ chat_template_kwargs: { enable_thinking: false } } as Record<string, unknown>),
    });
    const parts: string[] = [];
    for await (const chunk of stream) {
      parts.push(chunk.choices[0]?.delta?.content ?? '');
    }
    const reply = parts.join('').trim();
    if (!reply) {
      throw new Error('Chunking model returned an empty reply');
    }
    return reply;
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }
    const client = this.createEmbeddingClient(120_000);
    const response = await client.embeddings.create({
      model: this.embeddingModel,
      input: texts,
    });
    return [...response.data]
      .sort((left, right) => left.index - right.index)
      .map((item) => item.embedding);
  }

  private openaiBaseUrl(baseUrl: string): string {
    return `${baseUrl.replace(/\/$/, '')}/v1`;
  }

  private async probe(baseUrl: string): Promise<boolean> {
    const url = `${baseUrl.replace(/\/$/, '')}/health`;
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${this.config.values.vllmApiKey}` },
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
