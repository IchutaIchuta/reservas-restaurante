import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAcceso } from './log-acceso.entity.js';
import { LogAccesosService } from './log-accesos.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([LogAcceso])],
  providers: [LogAccesosService],
  exports: [LogAccesosService],
})
export class LogAccesosModule {}
