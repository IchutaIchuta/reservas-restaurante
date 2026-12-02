import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

// Filtros por la URL: /api/platos?buscar=pique&categoriaId=2&incluirInactivos=true
export class ListarPlatosDto {
  @ApiPropertyOptional({ description: 'Parte del nombre o de la descripción' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(80, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({ description: 'Id de la categoría' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'categoriaId debe ser un número' })
  @Min(1, { message: 'categoriaId debe ser un número' })
  categoriaId?: number;

  @ApiPropertyOptional({ description: 'true = mostrar también los platos desactivados' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'incluirInactivos debe ser true o false' })
  incluirInactivos?: boolean;
}
