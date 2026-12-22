import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Agent } from '../agents/entities/agent.entity.js';
import { AgentKnowledgeFile } from '../agents/entities/agent-knowledge-file.entity.js';
import { LlmService } from '../ai/llm/llm.service.js';
import { StorageService } from '../storage/storage.service.js';
import { CHUNK_SYSTEM_PROMPT, parseKnowledgeSections, type KnowledgeSection } from './chunk-sections.js';
import { extractKnowledgeText, splitTextWindows } from './extract-text.js';
import type { KnowledgeJob } from './agent-queue.service.js';

const EMBEDDING_DIMENSIONS = 2560;

type PreparedChunk = KnowledgeSection & {
  fileId: number;
  embedding: number[];
};

@Injectable()
export class KnowledgeProcessorService {
  private readonly logger = new Logger(KnowledgeProcessorService.name);

  constructor(
    @InjectRepository(Agent) private readonly agents: Repository<Agent>,
    @InjectRepository(AgentKnowledgeFile)
    private readonly knowledgeFiles: Repository<AgentKnowledgeFile>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly storage: StorageService,
    private readonly llm: LlmService,
  ) {}

  async process(job: KnowledgeJob): Promise<void> {
    const agent = await this.agents.findOne({ where: { id: job.agentId, userId: job.userId } });
    if (!agent) {
      this.logger.warn(`Skipping missing agent ${job.agentId}`);
      return;
    }
    const files = await this.knowledgeFiles.find({
      where: { agentId: agent.id },
      order: { id: 'ASC' },
    });
    if (files.length === 0) {
      throw new Error('Agent has no knowledge files');
    }

    const prepared: PreparedChunk[] = [];
    for (const file of files) {
      const bytes = await this.storage.downloadObject(file.fileUrl);
      const text = await extractKnowledgeText({
        contentType: file.contentType,
        filename: file.originalFilename,
        bytes,
      });
      if (!text) {
        throw new Error(`No text extracted from ${file.originalFilename}`);
      }
      const sections = await this.chunkFile(file.originalFilename, text);
      const embeddings = await this.llm.embedTexts(sections.map((section) => section.content));
      if (embeddings.length !== sections.length) {
        throw new Error('Embedding count did not match chunk count');
      }
      sections.forEach((section, index) => {
        const embedding = embeddings[index];
        if (!embedding || embedding.length !== EMBEDDING_DIMENSIONS) {
          throw new Error('Embedding dimension did not match the vector column');
        }
        prepared.push({ ...section, fileId: file.id, embedding });
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.query('DELETE FROM agent_knowledge_chunks WHERE agent_id = $1', [agent.id]);
      for (const chunk of prepared) {
        await manager.query(
          `
            INSERT INTO agent_knowledge_chunks
              (agent_id, token, file_id, category, title, content, embedding)
            VALUES ($1, $2, $3, $4, $5, $6, $7::vector)
          `,
          [
            agent.id,
            agent.token,
            chunk.fileId,
            chunk.category,
            chunk.title,
            chunk.content,
            toVectorLiteral(chunk.embedding),
          ],
        );
      }
      await manager.query(`UPDATE agents SET status = 'active' WHERE id = $1`, [agent.id]);
    });
  }

  private async chunkFile(filename: string, text: string): Promise<KnowledgeSection[]> {
    const sections: KnowledgeSection[] = [];
    for (const window of splitTextWindows(text)) {
      const raw = await this.llm.completeChunking(
        CHUNK_SYSTEM_PROMPT,
        `File: ${filename}\n\n${window}`,
      );
      sections.push(...parseKnowledgeSections(raw));
    }
    if (sections.length === 0) {
      throw new Error(`No chunks produced for ${filename}`);
    }
    return sections;
  }
}

function toVectorLiteral(values: number[]): string {
  return `[${values.join(',')}]`;
}
