import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ChatHistory1735000000000 implements MigrationInterface {
  name = 'ChatHistory1735000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS chat_discussions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
        token VARCHAR(128) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        last_message_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_chat_discussions_agent_id ON chat_discussions (agent_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_chat_discussions_token ON chat_discussions (token)`,
    );
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id SERIAL PRIMARY KEY,
        discussion_id UUID NOT NULL REFERENCES chat_discussions(id) ON DELETE CASCADE,
        role VARCHAR(16) NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT chat_messages_role_check CHECK (role IN ('visitor', 'agent'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_chat_messages_discussion_id ON chat_messages (discussion_id)`,
    );
    // pgvector HNSW on vector is limited to 2000 dimensions; Qwen embeddings are 2560.
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS ix_agent_knowledge_chunks_embedding
      ON agent_knowledge_chunks
      USING hnsw ((embedding::halfvec(2560)) halfvec_cosine_ops)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS ix_agent_knowledge_chunks_embedding`);
    await queryRunner.query(`DROP TABLE IF EXISTS chat_messages`);
    await queryRunner.query(`DROP TABLE IF EXISTS chat_discussions`);
  }
}
