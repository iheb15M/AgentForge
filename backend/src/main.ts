import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './common/configure-app.js';
import { loadEnv } from './config/env.js';
import { initDatabase } from './database/database-init.js';

async function bootstrap() {
  await initDatabase();
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const env = loadEnv();
  await app.listen(env.port, '0.0.0.0');
}

await bootstrap();
