import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AgentKnowledgeChunks1734900000000 implements MigrationInterface {
  name = 'AgentKnowledgeChunks1734900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS vector`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS agent_knowledge_chunks (
        id SERIAL PRIMARY KEY,
        agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
        token VARCHAR(128) NOT NULL,
        file_id INTEGER REFERENCES agent_knowledge_files(id) ON DELETE SET NULL,
        category VARCHAR(255) NOT NULL,
        title VARCHAR(512) NOT NULL,
        content TEXT NOT NULL,
        embedding vector(2560) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_agent_knowledge_chunks_agent_id ON agent_knowledge_chunks (agent_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_agent_knowledge_chunks_token ON agent_knowledge_chunks (token)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS agent_knowledge_chunks`);
  }
}
