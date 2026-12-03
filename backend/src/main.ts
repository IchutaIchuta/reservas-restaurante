import { NestFactory } from '@nestjs/core';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const produccion = config.get<string>('NODE_ENV') === 'production';
  if (produccion) revisarConfiguracionDeProduccion(config);

  // Todas las rutas empiezan con /api
  app.setGlobalPrefix('api');

  // Valida los DTOs y elimina los campos que no estén declarados
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Solo el frontend puede llamar a la API desde el navegador (en producción, el dominio de Vercel)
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
  await prepararBaseDeDatos(app, produccion);

  // Render (y otros hostings) indican el puerto en PORT; en local se usa PUERTO
  const puerto = Number(config.get('PORT') ?? config.get('PUERTO', 3000));
  await app.listen(puerto);
  console.log(`API lista en http://localhost:${puerto}/api`);
  console.log(`Swagger en http://localhost:${puerto}/api/docs`);
}
// En producción no arranca con una configuración insegura
function revisarConfiguracionDeProduccion(config: ConfigService) {
  const errores: string[] = [];
  if ((config.get<string>('JWT_SECRETO') ?? '').length < 32) {
    errores.push('JWT_SECRETO debe tener al menos 32 caracteres aleatorios');
  }
  if (config.get<string>('CAPTCHA_MOSTRAR_EN_CONSOLA') === 'true') {
    errores.push('CAPTCHA_MOSTRAR_EN_CONSOLA debe ser false');
  }
  if (errores.length > 0) {
    throw new Error(`Configuración de producción insegura: ${errores.join('; ')}`);
  }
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
