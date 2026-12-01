import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

// Filtros por la URL: /api/mesas?buscar=terraza&ubicacion=Terraza&incluirInactivas=true
export class ListarMesasDto {
  @ApiPropertyOptional({ description: 'Número exacto de mesa o parte de la ubicación' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(50, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({ description: 'Ubicación exacta, por ejemplo "Terraza"' })
  @IsOptional()
  @IsString({ message: 'La ubicación debe ser texto' })
  @MaxLength(50, { message: 'La ubicación no puede tener más de 50 caracteres' })
  ubicacion?: string;

  @ApiPropertyOptional({ description: 'true = mostrar también las mesas desactivadas' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'incluirInactivas debe ser true o false' })
  incluirInactivas?: boolean;
}
