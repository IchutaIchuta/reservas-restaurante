import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstadoModule } from './estado/estado.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { LogAccesosModule } from './log-accesos/log-accesos.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfiguracionModule } from './configuracion/configuracion.module.js';
import { MesasModule } from './mesas/mesas.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { PlatosModule } from './platos/platos.module.js';
import { ReservasModule } from './reservas/reservas.module.js';
import { ReportesModule } from './reportes/reportes.module.js';

@Module({
  imports: [
    // Lee las variables del archivo .env
    ConfigModule.forRoot({ isGlobal: true }),

    // Conexión a PostgreSQL con los datos del .env
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // En la nube (Neon) llega una sola URL y la conexión va cifrada con SSL.
        // En local, Docker y Kubernetes se usan los datos por separado.
        const url = config.get<string>('DATABASE_URL');
        const conexion = url
          ? { url, ssl: true }
          : {
              host: config.get<string>('DB_HOST', 'localhost'),
              port: Number(config.get('DB_PUERTO', 5432)),
              username: config.get<string>('DB_USUARIO', 'postgres'),
              password: config.get<string>('DB_PASSWORD'),
              database: config.get<string>('DB_NOMBRE', 'reservas_db'),
            };
        return {
          type: 'postgres' as const,
          ...conexion,
          autoLoadEntities: true,
          // Desarrollo: crea/actualiza las tablas automáticamente.
          // Producción (Docker, Kubernetes, Render): las tablas salen de las migraciones (main.ts las ejecuta al arrancar)
          synchronize: config.get<string>('NODE_ENV') !== 'production',
          migrations: [join(import.meta.dirname, 'migraciones', '*.js')],
        };
      },
    }),

    EstadoModule,
    UsuariosModule,
    LogAccesosModule,
    AuthModule,
    ConfiguracionModule,
    MesasModule,
    CategoriasModule,
    PlatosModule,
    ReservasModule,
    ReportesModule,
  ],
})
export class AppModule {}
