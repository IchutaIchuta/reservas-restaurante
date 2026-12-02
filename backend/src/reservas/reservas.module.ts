import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from './reserva.entity.js';
import { Mesa } from '../mesas/mesa.entity.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { ConfiguracionModule } from '../configuracion/configuracion.module.js';
import { ReservasService } from './reservas.service.js';
import { ReglasReservaService } from './reglas-reserva.service.js';
import { ReservasController } from './reservas.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva, Mesa, Usuario]), ConfiguracionModule],
  controllers: [ReservasController],
  providers: [ReservasService, ReglasReservaService],
  // Las reglas las reutilizará Recepción (Módulo 6B) y Mesas (no desactivar con reservas futuras)
  exports: [ReglasReservaService],
})
export class ReservasModule {}
