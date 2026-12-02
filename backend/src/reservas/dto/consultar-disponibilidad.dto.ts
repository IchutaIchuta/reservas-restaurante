import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { EsFecha } from './validadores.js';

// /api/reservas/disponibilidad?fecha=2026-12-05&personas=4
export class ConsultarDisponibilidadDto {
  @ApiProperty({ example: '2026-12-05', description: 'Fecha a consultar (AAAA-MM-DD)' })
  @EsFecha()
  fecha: string;

  @ApiProperty({ example: 4, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'La cantidad de personas debe ser un número entero' })
  @Min(1, { message: 'Debe ser al menos 1 persona' })
  @Max(100, { message: 'La cantidad de personas es demasiado grande' })
  personas: number;
}
