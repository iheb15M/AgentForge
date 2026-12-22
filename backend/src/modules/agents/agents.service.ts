import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AppConfigService } from '../../config/app-config.service.js';
import { Agent } from './entities/agent.entity.js';
import { AgentKnowledgeFile } from './entities/agent-knowledge-file.entity.js';
import { Language } from './entities/language.entity.js';
import { Persona } from './entities/persona.entity.js';
import { Tone } from './entities/tone.entity.js';
import { AgentQueueService } from '../queue/agent-queue.service.js';
import { StorageService } from '../storage/storage.service.js';
import { createAgentToken } from './agent-token.js';
import {
  AgentCreateDto,
  AgentUpdateDto,
  KnowledgeFileCreateDto,
  MAX_KNOWLEDGE_FILES,
  type AgentStatus,
} from './dto/agent.dto.js';

export type AgentPublic = {
  id: number;
  name: string;
  description: string;
  tone: string;
  persona: string;
  response_length: string;
  languages: string[];
  theme_color: string;
  image_url: string | null;
  token: string;
  status: AgentStatus;
};

export function inactiveStatusReply(status: string): string {
  return `This agent is ${status} and cannot reply right now.`;
}

export type AgentEmbedPublic = Omit<AgentPublic, 'id' | 'token'>;

export type KnowledgeFilePublic = {
  id: number;
  filename: string;
  content_type: string;
  size_bytes: number;
  file_url: string;
};

@Injectable()
export class AgentsService {
  constructor(
    @InjectRepository(Agent) private readonly agents: Repository<Agent>,
    @InjectRepository(Tone) private readonly tones: Repository<Tone>,
    @InjectRepository(Persona) private readonly personas: Repository<Persona>,
    @InjectRepository(Language) private readonly languages: Repository<Language>,
    @InjectRepository(AgentKnowledgeFile)
    private readonly knowledgeFiles: Repository<AgentKnowledgeFile>,
    private readonly storage: StorageService,
    private readonly config: AppConfigService,
    private readonly queue: AgentQueueService,
  ) {}

  toPublic(agent: Agent): AgentPublic {
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      tone: agent.tone.name,
      persona: agent.persona.name,
      response_length: agent.responseLength,
      languages: agent.languages.map((language) => language.name),
      theme_color: agent.themeColor,
      image_url: agent.imageUrl,
      token: agent.token,
      status: agent.status as AgentStatus,
    };
  }

  toEmbed(agent: Agent): AgentEmbedPublic {
    const owned = this.toPublic(agent);
    return {
      name: owned.name,
      description: owned.description,
      tone: owned.tone,
      persona: owned.persona,
      response_length: owned.response_length,
      languages: owned.languages,
      theme_color: owned.theme_color,
      image_url: owned.image_url,
      status: owned.status,
    };
  }

  toKnowledge(file: AgentKnowledgeFile): KnowledgeFilePublic {
    return {
      id: file.id,
      filename: file.originalFilename,
      content_type: file.contentType,
      size_bytes: file.sizeBytes,
      file_url: file.fileUrl,
    };
  }

  private relations = {
    tone: true,
    persona: true,
    languages: true,
    knowledgeFiles: true,
  } as const;

  async listForUser(userId: number): Promise<Agent[]> {
    return this.agents.find({
      where: { userId },
      relations: this.relations,
      order: { id: 'DESC' },
    });
  }

  async getForUser(agentId: number, userId: number): Promise<Agent> {
    const agent = await this.agents.findOne({
      where: { id: agentId, userId },
      relations: this.relations,
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    return agent;
  }

  async getByToken(token: string): Promise<Agent> {
    const agent = await this.agents.findOne({
      where: { token },
      relations: this.relations,
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    return agent;
  }

  async create(userId: number, body: AgentCreateDto): Promise<Agent> {
    this.requireOwnedImage(body.image_url ?? null, userId);
    const agent = this.agents.create({
      userId,
      name: body.name,
      description: body.description,
      tone: await this.tone(body.tone),
      persona: await this.persona(body.persona),
      responseLength: body.response_length ?? 'Balanced',
      languages: await this.languageRows(body.languages ?? ['English']),
      themeColor: body.theme_color,
      imageUrl: body.image_url ?? null,
      token: createAgentToken(this.config.values.agentTokenSecret),
      status: 'pending',
    });
    const saved = await this.agents.save(agent);
    return this.getForUser(saved.id, userId);
  }

  async update(agentId: number, userId: number, body: AgentUpdateDto): Promise<Agent> {
    const agent = await this.getForUser(agentId, userId);
    if (body.image_url !== undefined) {
      this.requireOwnedImage(body.image_url, userId);
      agent.imageUrl = body.image_url;
    }
    if (body.tone !== undefined) {
      agent.tone = await this.tone(body.tone);
    }
    if (body.persona !== undefined) {
      agent.persona = await this.persona(body.persona);
    }
    if (body.languages !== undefined) {
      agent.languages = await this.languageRows(body.languages);
    }
    if (body.name !== undefined) {
      agent.name = body.name;
    }
    if (body.description !== undefined) {
      agent.description = body.description;
    }
    if (body.response_length !== undefined) {
      agent.responseLength = body.response_length;
    }
    if (body.theme_color !== undefined) {
      agent.themeColor = body.theme_color;
    }
    if (body.status !== undefined) {
      agent.status = body.status;
    }
    await this.agents.save(agent);
    return this.getForUser(agentId, userId);
  }

  async delete(agentId: number, userId: number): Promise<void> {
    const agent = await this.getForUser(agentId, userId);
    for (const stored of agent.knowledgeFiles ?? []) {
      await this.storage.deleteStoredObject(stored.fileUrl);
    }
    await this.agents.delete({ id: agent.id, userId });
  }

  async listKnowledge(agentId: number, userId: number): Promise<AgentKnowledgeFile[]> {
    await this.getForUser(agentId, userId);
    return this.knowledgeFiles.find({
      where: { agentId },
      order: { id: 'ASC' },
    });
  }

  async addKnowledge(
    agentId: number,
    userId: number,
    body: KnowledgeFileCreateDto,
  ): Promise<AgentKnowledgeFile> {
    await this.getForUser(agentId, userId);
    if (!this.storage.knowledgeBelongsToUser(body.file_url, userId)) {
      throw new UnprocessableEntityException('File URL was not issued for this user');
    }
    const count = await this.knowledgeFiles.count({ where: { agentId } });
    if (count >= MAX_KNOWLEDGE_FILES) {
      throw new UnprocessableEntityException('An agent can have at most 10 knowledge files');
    }
    const stored = this.knowledgeFiles.create({
      agentId,
      originalFilename: body.filename,
      contentType: body.content_type,
      sizeBytes: body.size_bytes,
      fileUrl: body.file_url,
    });
    return this.knowledgeFiles.save(stored);
  }

  async deleteKnowledge(agentId: number, userId: number, fileId: number): Promise<void> {
    await this.getForUser(agentId, userId);
    const stored = await this.knowledgeFiles.findOne({ where: { agentId, id: fileId } });
    if (!stored) {
      throw new NotFoundException('File not found');
    }
    const count = await this.knowledgeFiles.count({ where: { agentId } });
    if (count <= 1) {
      throw new UnprocessableEntityException('An agent must keep at least one knowledge file');
    }
    await this.storage.deleteStoredObject(stored.fileUrl);
    await this.knowledgeFiles.delete({ id: stored.id, agentId });
  }

  async processKnowledge(agentId: number, userId: number): Promise<Agent> {
    const agent = await this.getForUser(agentId, userId);
    const count = await this.knowledgeFiles.count({ where: { agentId } });
    if (count < 1) {
      throw new UnprocessableEntityException('At least one knowledge file is required');
    }
    agent.status = 'queued';
    await this.agents.save(agent);
    await this.queue.enqueue(agent.id, userId);
    return this.getForUser(agentId, userId);
  }

  private async tone(name: string): Promise<Tone> {
    const tone = await this.tones.findOne({ where: { name } });
    if (!tone) {
      throw new UnprocessableEntityException('Unknown tone');
    }
    return tone;
  }

  private async persona(name: string): Promise<Persona> {
    const persona = await this.personas.findOne({ where: { name } });
    if (!persona) {
      throw new UnprocessableEntityException('Unknown persona');
    }
    return persona;
  }

  private async languageRows(names: string[]): Promise<Language[]> {
    const found = await this.languages.find({ where: { name: In(names) } });
    const byName = new Map(found.map((language) => [language.name, language]));
    const ordered = names.map((name) => byName.get(name)).filter((item): item is Language => Boolean(item));
    if (ordered.length !== names.length) {
      throw new UnprocessableEntityException('Unknown language');
    }
    return ordered;
  }

  private requireOwnedImage(imageUrl: string | null, userId: number): void {
    if (imageUrl !== null && !this.storage.imageBelongsToUser(imageUrl, userId)) {
      throw new UnprocessableEntityException('Image URL was not issued for this user');
    }
  }
}
