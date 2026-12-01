import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { ContrasenaNoDebil } from '../fortaleza-contrasena.js';

export class RegistroDto {
  @ApiProperty({ example: 'Juan Pérez Mamani' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @MaxLength(120, { message: 'El nombre no puede tener más de 120 caracteres' })
  nombreCompleto: string;

  @ApiProperty({ example: 'juan@correo.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(120, { message: 'El correo no puede tener más de 120 caracteres' })
  correo: string;

  @ApiProperty({ example: '71234567', description: 'Solo números, de 7 a 15 dígitos' })
  @Matches(/^\d{7,15}$/, { message: 'El celular debe tener solo números (7 a 15 dígitos)' })
  celular: string;

  @ApiProperty({
    example: 'Clave2026!',
    description: 'No puede ser DÉBIL (mínimo 8 caracteres y 2 tipos de carácter)',
  })
  @IsString({ message: 'La contraseña debe ser texto' })
  @MaxLength(72, { message: 'La contraseña no puede tener más de 72 caracteres' })
  @ContrasenaNoDebil()
  password: string;
}
