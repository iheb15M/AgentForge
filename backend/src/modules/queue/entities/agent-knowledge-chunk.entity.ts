import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import type { Agent } from '../../agents/entities/agent.entity.js';
import type { AgentKnowledgeFile } from '../../agents/entities/agent-knowledge-file.entity.js';

@Entity({ name: 'agent_knowledge_chunks' })
export class AgentKnowledgeChunk {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'agent_id', type: 'int' })
  agentId: number;

  @Column({ type: 'varchar', length: 128 })
  token: string;

  @Column({ name: 'file_id', type: 'int', nullable: true })
  fileId: number | null;

  @Column({ type: 'varchar', length: 255 })
  category: string;

  @Column({ type: 'varchar', length: 512 })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne('Agent', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agent_id' })
  agent: Relation<Agent>;

  @ManyToOne('AgentKnowledgeFile', { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'file_id' })
  file: Relation<AgentKnowledgeFile> | null;
}
