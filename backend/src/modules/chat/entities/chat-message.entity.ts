import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import type { ChatDiscussion } from './chat-discussion.entity.js';

export type ChatMessageRole = 'visitor' | 'agent';

@Entity({ name: 'chat_messages' })
export class ChatMessage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'discussion_id', type: 'uuid' })
  discussionId: string;

  @Column({ type: 'varchar', length: 16 })
  role: ChatMessageRole;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne('ChatDiscussion', 'messages', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'discussion_id' })
  discussion: Relation<ChatDiscussion>;
}
