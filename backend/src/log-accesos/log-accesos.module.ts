import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAcceso } from './log-acceso.entity.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { ConfiguracionModule } from '../configuracion/configuracion.module.js';
import { LogAccesosService } from './log-accesos.service.js';
import { LogConsultasService } from './log-consultas.service.js';
import { LogAccesosController } from './log-accesos.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([LogAcceso, Usuario]), ConfiguracionModule],
  controllers: [LogAccesosController],
  providers: [LogAccesosService, LogConsultasService],
  exports: [LogAccesosService],
})
export class LogAccesosModule {}
