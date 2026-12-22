import { UnprocessableEntityException, ValidationPipe, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { urlencoded } from 'express';
import { HttpErrorFilter } from './http-exception.filter.js';
import { loadEnv } from '../config/env.js';

export function configureApp(app: INestApplication): void {
  const env = loadEnv();
  app.use(urlencoded({ extended: true }));
  app.enableCors({
    origin: env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      errorHttpStatusCode: 422,
      exceptionFactory: (errors) =>
        new UnprocessableEntityException({
          detail: errors.flatMap((error) =>
            Object.values(error.constraints ?? {}).map((msg) => ({ msg, loc: error.property })),
          ),
        }),
    }),
  );
  app.useGlobalFilters(new HttpErrorFilter());

  const swagger = new DocumentBuilder()
    .setTitle('AgentForge API')
    .setDescription('Register, sign in, and prepare to build your own AI agent.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json',
    customSiteTitle: 'AgentForge API',
  });
}
