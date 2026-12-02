import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Mesa } from './mesa.entity.js';
import { Reserva } from '../reservas/reserva.entity.js';
import { MesasService } from './mesas.service.js';
import { MesasController } from './mesas.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Mesa, Reserva])],
  controllers: [MesasController],
  providers: [MesasService],
  exports: [MesasService],
})
export class MesasModule {}
