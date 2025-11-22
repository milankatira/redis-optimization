import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Redis Optimization Demo')
    .setDescription(
      'NestJS application demonstrating Redis performance optimizations including Pipelining, Lua Scripting, Smart Caching, Hash Structures, and SCAN iteration',
    )
    .setVersion('1.0')
    .addTag('redis', 'Redis optimization endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3001);
  console.log(`Application is running on: http://localhost:3001`);
  console.log(`Swagger documentation available at: http://localhost:3001/api`);
}
bootstrap();
