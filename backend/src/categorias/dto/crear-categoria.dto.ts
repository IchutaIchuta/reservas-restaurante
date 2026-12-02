import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CrearCategoriaDto {
  @ApiProperty({ example: 'Sopas', maxLength: 50, description: 'Nombre único de la categoría' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(50, { message: 'El nombre no puede tener más de 50 caracteres' })
  nombre: string;

  @ApiPropertyOptional({
    example: 5,
    minimum: 0,
    maximum: 999,
    description: 'Posición en la carta (menor = primero). Si no se envía al crear, va al final',
  })
  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero' })
  @Min(0, { message: 'El orden debe ser como mínimo 0' })
  @Max(999, { message: 'El orden debe ser como máximo 999' })
  orden?: number;
}
