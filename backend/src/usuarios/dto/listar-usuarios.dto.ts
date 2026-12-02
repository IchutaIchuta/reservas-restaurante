import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { Rol } from '../rol.enum.js';

// Filtros que llegan por la URL: /api/usuarios?buscar=ana&rol=CLIENTE&incluirInactivos=true
export class ListarUsuariosDto {
  @ApiPropertyOptional({ description: 'Texto a buscar en el nombre o el correo' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La búsqueda debe ser texto' })
  @MaxLength(120, { message: 'La búsqueda es demasiado larga' })
  buscar?: string;

  @ApiPropertyOptional({ enum: Rol })
  @IsOptional()
  @IsEnum(Rol, { message: 'El rol debe ser ADMIN, RECEPCION o CLIENTE' })
  rol?: Rol;

  @ApiPropertyOptional({ description: 'true = mostrar también los usuarios desactivados' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'incluirInactivos debe ser true o false' })
  incluirInactivos?: boolean;
}
