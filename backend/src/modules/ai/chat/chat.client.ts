import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import { PromptLibraryService, type RetrievedKnowledge } from '../prompts/library.js';
import { wrapUserMessage } from '../security/policies.js';

export class ChatUnavailable extends Error {
  constructor() {
    super('Chat is unavailable');
    this.name = 'ChatUnavailable';
  }
}

export type ChatHistoryTurn = {
  role: 'visitor' | 'agent';
  content: string;
};

export type ChatTurn = {
  message: string;
  name: string;
  tone: string;
  persona: string;
  responseLength: string;
  languages: string[];
  description: string;
  knowledge?: RetrievedKnowledge[];
  history?: ChatHistoryTurn[];
};

@Injectable()
export class ChatClient {
  constructor(
    private readonly llm: LlmService,
    private readonly prompts: PromptLibraryService,
  ) {}

  buildSystemPrompt(
    name: string,
    tone: string,
    persona: string,
    responseLength: string,
    languages: string[],
    description = '',
    knowledge: RetrievedKnowledge[] = [],
  ): string {
    return this.prompts.composeSystemPrompt(
      name,
      tone,
      persona,
      responseLength,
      languages,
      description,
      knowledge,
    );
  }

  async completeChat(turn: ChatTurn): Promise<string> {
    try {
      const client = this.llm.createChatClient();
      const history = (turn.history ?? []).map((item) => ({
        role: item.role === 'agent' ? ('assistant' as const) : ('user' as const),
        content: item.role === 'visitor' ? wrapUserMessage(item.content) : item.content,
      }));
      const stream = await client.chat.completions.create({
        model: this.llm.chatModel,
        messages: [
          {
            role: 'system',
            content: this.buildSystemPrompt(
              turn.name,
              turn.tone,
              turn.persona,
              turn.responseLength,
              turn.languages,
              turn.description,
              turn.knowledge ?? [],
            ),
          },
          ...history,
          { role: 'user', content: wrapUserMessage(turn.message) },
        ],
        stream: true,
        // vLLM accepts this extra field to disable Qwen thinking traces.
        ...({ chat_template_kwargs: { enable_thinking: false } } as Record<string, unknown>),
      });
      const parts: string[] = [];
      for await (const chunk of stream) {
        parts.push(chunk.choices[0]?.delta?.content ?? '');
      }
      const reply = parts.join('');
      if (!reply) {
        throw new ChatUnavailable();
      }
      return reply;
    } catch (error) {
      if (error instanceof ChatUnavailable) {
        throw error;
      }
      throw new ChatUnavailable();
    }
  }
}
