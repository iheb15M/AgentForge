import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import type { AgentKnowledgeFile } from './agent-knowledge-file.entity.js';
import { Language } from './language.entity.js';
import { Persona } from './persona.entity.js';
import { Tone } from './tone.entity.js';

@Entity({ name: 'agents' })
export class Agent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 2000 })
  description: string;

  @Column({ name: 'tone_id', type: 'int' })
  toneId: number;

  @Column({ name: 'persona_id', type: 'int' })
  personaId: number;

  @Column({ name: 'response_length', type: 'varchar', length: 16, default: 'Balanced' })
  responseLength: string;

  @Column({ name: 'theme_color', type: 'varchar', length: 7 })
  themeColor: string;

  @Column({ name: 'image_url', type: 'varchar', length: 1024, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 128, unique: true })
  token: string;

  @Column({ type: 'varchar', length: 16, default: 'pending' })
  status: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Tone)
  @JoinColumn({ name: 'tone_id' })
  tone: Tone;

  @ManyToOne(() => Persona)
  @JoinColumn({ name: 'persona_id' })
  persona: Persona;

  @ManyToMany(() => Language)
  @JoinTable({
    name: 'agent_languages',
    joinColumn: { name: 'agent_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'language_id', referencedColumnName: 'id' },
  })
  languages: Language[];

  @OneToMany('AgentKnowledgeFile', 'agent')
  knowledgeFiles: Relation<AgentKnowledgeFile>[];
}
