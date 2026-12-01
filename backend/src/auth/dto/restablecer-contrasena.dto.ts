import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ContrasenaNoDebil } from '../fortaleza-contrasena.js';

export class RestablecerContrasenaDto {
  @ApiProperty({ description: 'Token recibido en el enlace del correo' })
  @IsString({ message: 'El token debe ser texto' })
  @IsNotEmpty({ message: 'Falta el token' })
  token: string;

  @ApiProperty({ example: 'NuevaClave2026!' })
  @IsString({ message: 'La contraseña debe ser texto' })
  @MaxLength(72, { message: 'La contraseña no puede tener más de 72 caracteres' })
  @ContrasenaNoDebil()
  password: string;
}
