import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { EventoAcceso } from '../log-acceso.entity.js';
import { EsFecha } from '../../reservas/dto/validadores.js';

const recortar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// Filtros del log (sin paginación): los usa la lista y el PDF
export class FiltrosLogDto {
  @ApiPropertyOptional({ description: 'Correo o nombre del usuario' })
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(120, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({ enum: EventoAcceso })
  @IsOptional()
  @IsEnum(EventoAcceso, { message: 'El evento debe ser INGRESO, SALIDA, INTENTO_FALLIDO o BLOQUEO' })
  evento?: EventoAcceso;

  @ApiPropertyOptional({ example: '2026-11-25', description: 'Desde este día (hora de Bolivia, incluido)' })
  @IsOptional()
  @EsFecha()
  desde?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Hasta este día (hora de Bolivia, incluido)' })
  @IsOptional()
  @EsFecha()
  hasta?: string;

  @ApiPropertyOptional({ example: '127.0.0.1', description: 'IP completa o parte de ella' })
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'La IP debe ser texto' })
  @MaxLength(60, { message: 'La IP es demasiado larga' })
  ip?: string;
}

// GET /api/log-accesos: filtros + página
export class ListarLogDto extends FiltrosLogDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser 1 o más' })
  page?: number;

  @ApiPropertyOptional({ example: 20, default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un número entero' })
  @Min(1, { message: 'El límite debe ser al menos 1' })
  @Max(100, { message: 'El límite máximo es 100 registros por página' })
  limit?: number;
}
