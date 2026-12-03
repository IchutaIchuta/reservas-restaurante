import { NestFactory } from '@nestjs/core';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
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

  // Migraciones y datos iniciales (con candado, por si hay varias réplicas); también registra las rutas
  await prepararBaseDeDatos(app, config.get<string>('NODE_ENV') === 'production');

  const puerto = config.get<number>('PUERTO', 3000);
  await app.listen(puerto);
  console.log(`API lista en http://localhost:${puerto}/api`);
  console.log(`Swagger en http://localhost:${puerto}/api/docs`);
}
// Con varias réplicas (Kubernetes), todos los pods arrancan a la vez. Un candado de PostgreSQL
// (pg_advisory_lock) hace que uno solo a la vez ejecute las migraciones y los datos iniciales
// (ADMIN, configuración, mesas, carta); los demás esperan y después ya encuentran todo creado.
const CANDADO_ARRANQUE = 202501;

async function prepararBaseDeDatos(app: INestApplication, produccion: boolean) {
  const dataSource = app.get(DataSource);
  const conexion = dataSource.createQueryRunner();
  await conexion.connect();
  try {
    await conexion.query('SELECT pg_advisory_lock($1)', [CANDADO_ARRANQUE]);
    if (produccion) {
      const aplicadas = await dataSource.runMigrations();
      aplicadas.forEach((m) => console.log(`Migración aplicada: ${m.name}`));
    }
    // app.init() dispara onApplicationBootstrap: ahí cada módulo crea sus datos iniciales
    await app.init();
  } finally {
    await conexion.query('SELECT pg_advisory_unlock($1)', [CANDADO_ARRANQUE]);
    await conexion.release();
  }
}

await bootstrap();
