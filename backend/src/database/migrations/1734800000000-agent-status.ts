import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AgentStatus1734800000000 implements MigrationInterface {
  name = 'AgentStatus1734800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE agents
      ADD COLUMN IF NOT EXISTS status VARCHAR(16) NOT NULL DEFAULT 'pending'
    `);
    await queryRunner.query(`
      UPDATE agents
      SET status = 'active'
      WHERE status = 'pending'
    `);
    await queryRunner.query(`
      ALTER TABLE agents
      DROP CONSTRAINT IF EXISTS agents_status_check
    `);
    await queryRunner.query(`
      ALTER TABLE agents
      ADD CONSTRAINT agents_status_check
      CHECK (status IN ('active', 'paused', 'pending', 'queued'))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE agents DROP CONSTRAINT IF EXISTS agents_status_check`);
    await queryRunner.query(`ALTER TABLE agents DROP COLUMN IF EXISTS status`);
  }
}
