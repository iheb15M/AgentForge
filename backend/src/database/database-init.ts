import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source-options.js';

const STARTUP_ATTEMPTS = 10;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Wait for PostgreSQL, then apply pending TypeORM migrations. */
export async function initDatabase(): Promise<void> {
  let delaySeconds = 1;
  let lastError: unknown;
  for (let attempt = 1; attempt <= STARTUP_ATTEMPTS; attempt += 1) {
    const dataSource = new DataSource(buildDataSourceOptions());
    try {
      await dataSource.initialize();
      await dataSource.query('SELECT 1');
      await dataSource.runMigrations();
      await dataSource.destroy();
      return;
    } catch (error) {
      lastError = error;
      if (dataSource.isInitialized) {
        await dataSource.destroy();
      }
      if (attempt === STARTUP_ATTEMPTS) {
        break;
      }
      await sleep(delaySeconds * 1000);
      delaySeconds = Math.min(delaySeconds * 2, 8);
    }
  }
  throw lastError;
}
