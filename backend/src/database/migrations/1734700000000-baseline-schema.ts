import type { MigrationInterface, QueryRunner } from 'typeorm';

export class BaselineSchema1734700000000 implements MigrationInterface {
  name = 'BaselineSchema1734700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        hashed_password VARCHAR(512) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tones (
        id SERIAL PRIMARY KEY,
        name VARCHAR(32) NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS personas (
        id SERIAL PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS languages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(32) NOT NULL UNIQUE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        name VARCHAR(255) NOT NULL,
        description VARCHAR(2000) NOT NULL,
        tone_id INTEGER NOT NULL REFERENCES tones(id),
        persona_id INTEGER NOT NULL REFERENCES personas(id),
        response_length VARCHAR(16) NOT NULL DEFAULT 'Balanced',
        theme_color VARCHAR(7) NOT NULL,
        image_url VARCHAR(1024),
        token VARCHAR(128) NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS ix_agents_user_id ON agents (user_id)`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS agent_languages (
        agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
        language_id INTEGER NOT NULL REFERENCES languages(id),
        PRIMARY KEY (agent_id, language_id)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS agent_knowledge_files (
        id SERIAL PRIMARY KEY,
        agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
        original_filename VARCHAR(255) NOT NULL,
        content_type VARCHAR(64) NOT NULL,
        size_bytes INTEGER NOT NULL,
        file_url VARCHAR(1024) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS ix_agent_knowledge_files_agent_id ON agent_knowledge_files (agent_id)`,
    );

    await queryRunner.query(`
      INSERT INTO tones (name) VALUES
        ('Friendly'), ('Professional'), ('Direct'), ('Enthusiastic')
      ON CONFLICT (name) DO NOTHING
    `);
    await queryRunner.query(`
      INSERT INTO personas (name) VALUES
        ('Customer Support'), ('Sales Specialist'), ('Technical Guide'), ('Onboarding Coach')
      ON CONFLICT (name) DO NOTHING
    `);
    await queryRunner.query(`
      INSERT INTO languages (name) VALUES
        ('English'), ('French'), ('Arabic')
      ON CONFLICT (name) DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS agent_knowledge_files`);
    await queryRunner.query(`DROP TABLE IF EXISTS agent_languages`);
    await queryRunner.query(`DROP TABLE IF EXISTS agents`);
    await queryRunner.query(`DROP TABLE IF EXISTS languages`);
    await queryRunner.query(`DROP TABLE IF EXISTS personas`);
    await queryRunner.query(`DROP TABLE IF EXISTS tones`);
    await queryRunner.query(`DROP TABLE IF EXISTS users`);
  }
}
