import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from '../reservas/reserva.entity.js';
import { ConfiguracionModule } from '../configuracion/configuracion.module.js';
import { ReportesService } from './reportes.service.js';
import { ReportesController } from './reportes.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva]), ConfiguracionModule],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}
