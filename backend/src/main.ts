import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Todas las rutas empiezan con /api
  app.setGlobalPrefix('api');

  // Valida los DTOs y elimina los campos que no estén declarados
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Permite que el frontend (Vite) llame a la API
  app.enableCors({
    origin: config.get<string>('FRONTEND_URL', 'http://localhost:5173'),
  });

  // Documentación Swagger en /api/docs
  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('API Reservas Restaurante')
      .setDescription('Sistema de reservas online para restaurante')
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('api/docs', app, documento);

  const puerto = config.get<number>('PUERTO', 3000);
  await app.listen(puerto);
  console.log(`API lista en http://localhost:${puerto}/api`);
  console.log(`Swagger en http://localhost:${puerto}/api/docs`);
}
await bootstrap();
