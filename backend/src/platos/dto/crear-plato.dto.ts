import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// Quita espacios; un texto vacío se guarda como null (campo opcional sin valor)
const textoOpcional = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const limpio = value.trim();
  return limpio === '' ? null : limpio;
};

export class CrearPlatoDto {
  @ApiProperty({ example: 1, description: 'Id de una categoría activa' })
  @IsInt({ message: 'Debes elegir una categoría' })
  @Min(1, { message: 'Debes elegir una categoría' })
  categoriaId: number;

  @ApiProperty({ example: 'Pique macho', maxLength: 80, description: 'Nombre único del plato' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80, { message: 'El nombre no puede tener más de 80 caracteres' })
  nombre: string;

  @ApiPropertyOptional({
    example: 'Carne de res, salchicha, papas fritas y locoto',
    maxLength: 255,
    nullable: true,
  })
  @IsOptional()
  @Transform(textoOpcional)
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(255, { message: 'La descripción no puede tener más de 255 caracteres' })
  descripcion?: string | null;

  @ApiProperty({ example: 75.5, description: 'Precio en Bs (mayor a 0, hasta 2 decimales)' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número con hasta 2 decimales' })
  @Min(0.01, { message: 'El precio debe ser mayor a 0' })
  @Max(99999.99, { message: 'El precio no puede ser mayor a 99999,99 Bs' })
  precio: number;

  @ApiPropertyOptional({
    example: 'https://ejemplo.com/pique.jpg',
    nullable: true,
    description: 'URL de la imagen (opcional)',
  })
  @IsOptional()
  @Transform(textoOpcional)
  @IsUrl(
    { require_protocol: true, protocols: ['http', 'https'] },
    { message: 'La imagen debe ser una URL válida que empiece con http:// o https://' },
  )
  @MaxLength(500, { message: 'La URL de la imagen es demasiado larga' })
  imagenUrl?: string | null;
}
