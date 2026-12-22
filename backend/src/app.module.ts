import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfigModule } from './config/config.module.js';
import { buildDataSourceOptions } from './database/data-source-options.js';
import { AgentsModule } from './modules/agents/agents.module.js';
import { AiModule } from './modules/ai/ai.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { EmbedModule } from './modules/embed/embed.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { QueueModule } from './modules/queue/queue.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    AppConfigModule,
    TypeOrmModule.forRoot({
      ...buildDataSourceOptions(),
      autoLoadEntities: true,
    }),
    AuthModule,
    UsersModule,
    AgentsModule,
    StorageModule,
    AiModule,
    ChatModule,
    QueueModule,
    HealthModule,
    EmbedModule,
  ],
})
export class AppModule {}
