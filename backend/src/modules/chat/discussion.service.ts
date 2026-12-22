import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppConfigService } from '../../config/app-config.service.js';
import type { Agent } from '../agents/entities/agent.entity.js';
import { ChatDiscussion } from './entities/chat-discussion.entity.js';
import { ChatMessage, type ChatMessageRole } from './entities/chat-message.entity.js';

export type ChatMessagePublic = {
  id: number;
  role: ChatMessageRole;
  content: string;
  created_at: string;
};

export type ChatDiscussionPublic = {
  id: string;
  created_at: string;
  last_message_at: string;
  preview: string;
};

@Injectable()
export class DiscussionService {
  constructor(
    @InjectRepository(ChatDiscussion) private readonly discussions: Repository<ChatDiscussion>,
    @InjectRepository(ChatMessage) private readonly messages: Repository<ChatMessage>,
    private readonly config: AppConfigService,
  ) {}

  ttlHours(): number {
    return this.config.values.chatDiscussionTtlHours;
  }

  isActive(discussion: ChatDiscussion): boolean {
    const ttlMs = this.ttlHours() * 60 * 60 * 1000;
    return Date.now() - discussion.lastMessageAt.getTime() < ttlMs;
  }

  async findActive(agent: Agent, discussionId: string | null): Promise<ChatDiscussion | null> {
    if (!discussionId) {
      return null;
    }
    const discussion = await this.discussions.findOne({
      where: { id: discussionId, agentId: agent.id },
    });
    if (!discussion || !this.isActive(discussion)) {
      return null;
    }
    return discussion;
  }

  async create(agent: Agent): Promise<ChatDiscussion> {
    const discussion = this.discussions.create({
      agentId: agent.id,
      token: agent.token,
      lastMessageAt: new Date(),
    });
    return this.discussions.save(discussion);
  }

  async resolveOrCreate(agent: Agent, discussionId: string | null): Promise<ChatDiscussion> {
    return (await this.findActive(agent, discussionId)) ?? (await this.create(agent));
  }

  async listMessages(discussionId: string): Promise<ChatMessage[]> {
    return this.messages.find({
      where: { discussionId },
      order: { id: 'ASC' },
    });
  }

  async recentHistory(discussionId: string, limit = 12): Promise<ChatMessage[]> {
    const rows = await this.messages.find({
      where: { discussionId },
      order: { id: 'DESC' },
      take: limit,
    });
    return rows.reverse();
  }

  async addMessage(discussion: ChatDiscussion, role: ChatMessageRole, content: string): Promise<ChatMessage> {
    const saved = await this.messages.save(
      this.messages.create({
        discussionId: discussion.id,
        role,
        content,
      }),
    );
    discussion.lastMessageAt = new Date();
    await this.discussions.save(discussion);
    return saved;
  }

  async listForAgent(agentId: number): Promise<ChatDiscussionPublic[]> {
    const discussions = await this.discussions.find({
      where: { agentId },
      order: { lastMessageAt: 'DESC' },
    });
    const result: ChatDiscussionPublic[] = [];
    for (const discussion of discussions) {
      const last = await this.messages.findOne({
        where: { discussionId: discussion.id },
        order: { id: 'DESC' },
      });
      result.push({
        id: discussion.id,
        created_at: discussion.createdAt.toISOString(),
        last_message_at: discussion.lastMessageAt.toISOString(),
        preview: last?.content ?? '',
      });
    }
    return result;
  }

  async getForAgent(agentId: number, discussionId: string): Promise<ChatDiscussion> {
    const discussion = await this.discussions.findOne({
      where: { id: discussionId, agentId },
    });
    if (!discussion) {
      throw new NotFoundException('Discussion not found');
    }
    return discussion;
  }

  toMessagePublic(message: ChatMessage): ChatMessagePublic {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      created_at: message.createdAt.toISOString(),
    };
  }
}
