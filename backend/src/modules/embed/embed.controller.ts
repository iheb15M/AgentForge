import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AgentsService, inactiveStatusReply } from '../agents/agents.service.js';
import { ChatUnavailable } from '../ai/chat/chat.client.js';
import { PipelineService } from '../ai/security/pipeline.service.js';
import { RateLimitService } from '../ai/security/rate-limit.service.js';
import { discussionCookieName, readCookie, setDiscussionCookie } from '../chat/cookie.js';
import { DiscussionService } from '../chat/discussion.service.js';
import { RetrievalService } from '../chat/retrieval.service.js';
import { ChatDto } from './dto/chat.dto.js';

@Controller('embed')
export class EmbedController {
  constructor(
    private readonly agents: AgentsService,
    private readonly pipeline: PipelineService,
    private readonly rateLimit: RateLimitService,
    private readonly discussions: DiscussionService,
    private readonly retrieval: RetrievalService,
  ) {}

  @Get('agents/:token')
  async getPublicAgent(@Param('token') token: string) {
    return this.agents.toEmbed(await this.agents.getByToken(token));
  }

  @Get('agents/:token/chat')
  async restoreChat(
    @Param('token') token: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const agent = await this.agents.getByToken(token);
    const discussion = await this.discussions.findActive(
      agent,
      readCookie(request, discussionCookieName(token)),
    );
    if (!discussion) {
      return { discussion_id: null, messages: [] };
    }
    setDiscussionCookie(response, token, discussion.id, this.discussions.ttlHours());
    const messages = await this.discussions.listMessages(discussion.id);
    return {
      discussion_id: discussion.id,
      messages: messages.map((message) => this.discussions.toMessagePublic(message)),
    };
  }

  @Post('agents/:token/chat/new')
  @HttpCode(HttpStatus.OK)
  async newChat(
    @Param('token') token: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const agent = await this.agents.getByToken(token);
    const discussion = await this.discussions.create(agent);
    setDiscussionCookie(response, token, discussion.id, this.discussions.ttlHours());
    return { discussion_id: discussion.id, messages: [] };
  }

  @Post('agents/:token/chat')
  @HttpCode(HttpStatus.OK)
  async chat(
    @Param('token') token: string,
    @Body() body: ChatDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const agent = await this.agents.getByToken(token);
    const clientIp = request.ip || request.socket.remoteAddress || 'unknown';
    if (!this.rateLimit.allowChatRequest(token, clientIp)) {
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (agent.status !== 'active') {
      return { reply: inactiveStatusReply(agent.status) };
    }
    const discussion = await this.discussions.resolveOrCreate(
      agent,
      readCookie(request, discussionCookieName(token)),
    );
    setDiscussionCookie(response, token, discussion.id, this.discussions.ttlHours());
    const history = (await this.discussions.recentHistory(discussion.id)).map((message) => ({
      role: message.role,
      content: message.content,
    }));
    await this.discussions.addMessage(discussion, 'visitor', body.message);
    try {
      const knowledge = await this.retrieval.retrieve(agent.id, body.message);
      const reply = await this.pipeline.secureChat({
        message: body.message,
        name: agent.name,
        tone: agent.tone.name,
        persona: agent.persona.name,
        responseLength: agent.responseLength,
        languages: agent.languages.map((language) => language.name),
        description: agent.description,
        knowledge,
        history,
      });
      await this.discussions.addMessage(discussion, 'agent', reply);
      return { reply };
    } catch (error) {
      if (error instanceof ChatUnavailable) {
        throw new ServiceUnavailableException('Chat is unavailable');
      }
      throw error;
    }
  }
}
