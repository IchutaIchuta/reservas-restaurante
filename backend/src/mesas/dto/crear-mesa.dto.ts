import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CrearMesaDto {
  @ApiProperty({ example: 9, minimum: 1, maximum: 999, description: 'Número visible de la mesa (único)' })
  @IsInt({ message: 'El número de mesa debe ser un número entero' })
  @Min(1, { message: 'El número de mesa debe ser como mínimo 1' })
  @Max(999, { message: 'El número de mesa debe ser como máximo 999' })
  numero: number;

  @ApiProperty({ example: 4, minimum: 1, maximum: 20, description: 'Cantidad de personas' })
  @IsInt({ message: 'La capacidad debe ser un número entero' })
  @Min(1, { message: 'La capacidad debe ser como mínimo 1 persona' })
  @Max(20, { message: 'La capacidad debe ser como máximo 20 personas' })
  capacidad: number;

  @ApiProperty({ example: 'Terraza', maxLength: 50 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La ubicación debe ser texto' })
  @IsNotEmpty({ message: 'La ubicación es obligatoria' })
  @MaxLength(50, { message: 'La ubicación no puede tener más de 50 caracteres' })
  ubicacion: string;
}
