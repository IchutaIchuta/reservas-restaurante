import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { EsFecha } from '../../reservas/dto/validadores.js';
import { EstadoReserva } from '../../reservas/reserva.enums.js';

// ?desde=2026-11-01&hasta=2026-11-30 (máximo 366 días, se valida en el servicio)
export class RangoFechasDto {
  @ApiProperty({ example: '2026-11-01', description: 'Primer día del rango (incluido)' })
  @EsFecha()
  desde: string;

  @ApiProperty({ example: '2026-11-30', description: 'Último día del rango (incluido), máximo 366 días' })
  @EsFecha()
  hasta: string;
}

export class ReportePdfDto extends RangoFechasDto {
  @ApiPropertyOptional({ enum: EstadoReserva, description: 'Solo las reservas de este estado en la tabla' })
  @IsOptional()
  @IsEnum(EstadoReserva, { message: 'Estado no válido' })
  estado?: EstadoReserva;
}
