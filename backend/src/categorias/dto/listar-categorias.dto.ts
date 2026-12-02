import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

// Filtros por la URL: /api/categorias?buscar=pos&incluirInactivas=true
export class ListarCategoriasDto {
  @ApiPropertyOptional({ description: 'Parte del nombre' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(50, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({ description: 'true = mostrar también las categorías desactivadas' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'incluirInactivas debe ser true o false' })
  incluirInactivas?: boolean;
}
