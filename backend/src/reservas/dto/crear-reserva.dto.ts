import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { EsFecha, EsHora } from './validadores.js';

export class CrearReservaDto {
  @ApiProperty({ example: '2026-12-05', description: 'Fecha de la reserva (AAAA-MM-DD)' })
  @EsFecha()
  fecha: string;

  @ApiProperty({ example: '19:30', description: 'Hora de llegada (HH:MM, 24 horas)' })
  @EsHora()
  horaInicio: string;

  @ApiProperty({ example: 4, minimum: 1, description: 'Cantidad de personas' })
  @IsInt({ message: 'La cantidad de personas debe ser un número entero' })
  @Min(1, { message: 'Debe ser al menos 1 persona' })
  @Max(100, { message: 'La cantidad de personas es demasiado grande' })
  personas: number;

  @ApiPropertyOptional({ example: 'Es un cumpleaños, si es posible cerca de la ventana', maxLength: 200 })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const limpio = value.trim();
    return limpio === '' ? null : limpio;
  })
  @IsString({ message: 'La observación debe ser texto' })
  @MaxLength(200, { message: 'La observación no puede tener más de 200 caracteres' })
  observacion?: string | null;
}
