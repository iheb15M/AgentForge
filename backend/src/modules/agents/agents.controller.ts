import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { verifyPassword } from '../auth/password.js';
import { User } from '../users/entities/user.entity.js';
import { DiscussionService } from '../chat/discussion.service.js';
import { StorageService } from '../storage/storage.service.js';
import { AgentsService } from './agents.service.js';
import {
  AgentCreateDto,
  AgentUpdateDto,
  DeleteAgentDto,
  KnowledgeFileCreateDto,
  KnowledgeUploadDto,
  UploadDto,
} from './dto/agent.dto.js';

@Controller('agents')
@UseGuards(AuthGuard)
export class AgentsController {
  constructor(
    private readonly agents: AgentsService,
    private readonly storage: StorageService,
    private readonly discussions: DiscussionService,
  ) {}

  @Get()
  async list(@CurrentUser() user: User) {
    const agents = await this.agents.listForUser(user.id);
    return agents.map((agent) => this.agents.toPublic(agent));
  }

  @Post('uploads')
  @HttpCode(HttpStatus.OK)
  async createUpload(@Body() body: UploadDto, @CurrentUser() user: User) {
    const [uploadUrl, imageUrl] = await this.storage.createImageUpload(user.id, body.content_type);
    return { upload_url: uploadUrl, image_url: imageUrl };
  }

  @Post('knowledge/uploads')
  @HttpCode(HttpStatus.OK)
  async createKnowledgeUpload(@Body() body: KnowledgeUploadDto, @CurrentUser() user: User) {
    const [uploadUrl, fileUrl] = await this.storage.createKnowledgeUpload(user.id, body.content_type);
    return { upload_url: uploadUrl, file_url: fileUrl };
  }

  @Post()
  async create(@Body() body: AgentCreateDto, @CurrentUser() user: User) {
    return this.agents.toPublic(await this.agents.create(user.id, body));
  }

  @Get(':agentId/chats')
  async listChats(@Param('agentId', ParseIntPipe) agentId: number, @CurrentUser() user: User) {
    await this.agents.getForUser(agentId, user.id);
    return this.discussions.listForAgent(agentId);
  }

  @Get(':agentId/chats/:discussionId')
  async getChat(
    @Param('agentId', ParseIntPipe) agentId: number,
    @Param('discussionId') discussionId: string,
    @CurrentUser() user: User,
  ) {
    await this.agents.getForUser(agentId, user.id);
    const discussion = await this.discussions.getForAgent(agentId, discussionId);
    const messages = await this.discussions.listMessages(discussion.id);
    return {
      id: discussion.id,
      created_at: discussion.createdAt.toISOString(),
      last_message_at: discussion.lastMessageAt.toISOString(),
      messages: messages.map((message) => this.discussions.toMessagePublic(message)),
    };
  }

  @Get(':agentId')
  async getOne(@Param('agentId', ParseIntPipe) agentId: number, @CurrentUser() user: User) {
    return this.agents.toPublic(await this.agents.getForUser(agentId, user.id));
  }

  @Patch(':agentId')
  async update(
    @Param('agentId', ParseIntPipe) agentId: number,
    @Body() body: AgentUpdateDto,
    @CurrentUser() user: User,
  ) {
    return this.agents.toPublic(await this.agents.update(agentId, user.id, body));
  }

  @Delete(':agentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('agentId', ParseIntPipe) agentId: number,
    @Body() body: DeleteAgentDto,
    @CurrentUser() user: User,
  ) {
    await this.agents.getForUser(agentId, user.id);
    if (!(await verifyPassword(body.password, user.hashedPassword))) {
      throw new UnauthorizedException('Password is incorrect');
    }
    await this.agents.delete(agentId, user.id);
  }

  @Get(':agentId/knowledge')
  async listKnowledge(
    @Param('agentId', ParseIntPipe) agentId: number,
    @CurrentUser() user: User,
  ) {
    const files = await this.agents.listKnowledge(agentId, user.id);
    return files.map((file) => this.agents.toKnowledge(file));
  }

  @Post(':agentId/knowledge')
  async attachKnowledge(
    @Param('agentId', ParseIntPipe) agentId: number,
    @Body() body: KnowledgeFileCreateDto,
    @CurrentUser() user: User,
  ) {
    return this.agents.toKnowledge(await this.agents.addKnowledge(agentId, user.id, body));
  }

  @Delete(':agentId/knowledge/:fileId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteKnowledge(
    @Param('agentId', ParseIntPipe) agentId: number,
    @Param('fileId', ParseIntPipe) fileId: number,
    @CurrentUser() user: User,
  ) {
    await this.agents.deleteKnowledge(agentId, user.id, fileId);
  }

  @Post(':agentId/knowledge/process')
  @HttpCode(HttpStatus.OK)
  async processKnowledge(
    @Param('agentId', ParseIntPipe) agentId: number,
    @CurrentUser() user: User,
  ) {
    return this.agents.toPublic(await this.agents.processKnowledge(agentId, user.id));
  }
}
