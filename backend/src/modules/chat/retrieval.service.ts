import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { LlmService } from '../ai/llm/llm.service.js';

export type RetrievedChunk = {
  category: string;
  title: string;
  content: string;
};

const TOP_K = 5;

@Injectable()
export class RetrievalService {
  private readonly logger = new Logger(RetrievalService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly llm: LlmService,
  ) {}

  async retrieve(agentId: number, query: string): Promise<RetrievedChunk[]> {
    const existing = await this.dataSource.query(
      'SELECT 1 FROM agent_knowledge_chunks WHERE agent_id = $1 LIMIT 1',
      [agentId],
    );
    if (existing.length === 0) {
      return [];
    }
    try {
      const [embedding] = await this.llm.embedTexts([query]);
      if (!embedding?.length) {
        return [];
      }
      const rows = (await this.dataSource.query(
        `
          SELECT category, title, content
          FROM agent_knowledge_chunks
          WHERE agent_id = $1
          ORDER BY embedding::halfvec(2560) <=> $2::halfvec(2560)
          LIMIT $3
        `,
        [agentId, toVectorLiteral(embedding), TOP_K],
      )) as RetrievedChunk[];
      return rows;
    } catch (error) {
      this.logger.error(
        `Knowledge retrieval failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      return [];
    }
  }
}

function toVectorLiteral(values: number[]): string {
  return `[${values.join(',')}]`;
}
