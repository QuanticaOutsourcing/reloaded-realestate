import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger, RequestMethod } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import fastifyMultipart from '@fastify/multipart';
import fastifyCookie from '@fastify/cookie';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      trustProxy: true,
      bodyLimit: 10 * 1024 * 1024,
    }),
    { bufferLogs: true },
  );

  // Fastify plugins use module augmentation; the augmented FastifyInstance
  // types from different plugins do not unify, so we register with `never`
  // casts. The runtime contract (a fastify plugin function) is correct.
  await app.register(fastifyCookie as never);
  await app.register(fastifyMultipart as never, {
    limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  });

  // Replace the default JSON parser so we keep the raw bytes — Stripe webhooks
  // need them to verify the signature.
  const fastify = app.getHttpAdapter().getInstance() as unknown as {
    removeContentTypeParser: (contentType: string) => void;
    addContentTypeParser: (
      contentType: string,
      opts: { parseAs: 'buffer' | 'string' },
      handler: (
        req: unknown,
        body: Buffer,
        done: (err: Error | null, body?: unknown) => void,
      ) => void,
    ) => void;
  };
  fastify.removeContentTypeParser('application/json');
  fastify.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (req, body, done) => {
      (req as { rawBody?: Buffer }).rawBody = body;
      if (body.length === 0) return done(null, {});
      try {
        done(null, JSON.parse(body.toString('utf-8')));
      } catch (err) {
        done(err as Error);
      }
    },
  );

  app.enableCors({
    origin: process.env.NEXT_PUBLIC_APP_URL?.split(',') ?? ['http://localhost:3000'],
    credentials: true,
  });

  app.setGlobalPrefix('api/v1', {
    exclude: [
      { path: 'health', method: RequestMethod.GET },
      { path: 'api/auth/(.*)', method: RequestMethod.ALL },
      { path: 'api/v1/billing/webhook', method: RequestMethod.POST },
    ],
  });

  app.useGlobalFilters(new HttpExceptionFilter());

  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Reloaded API')
      .setDescription('Reloaded Realestate backend API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .addCookieAuth('better-auth.session_token')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port, '0.0.0.0');

  Logger.log(`api listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();
