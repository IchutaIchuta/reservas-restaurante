import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ContrasenaNoDebil } from '../../auth/fortaleza-contrasena.js';
import { Rol } from '../rol.enum.js';

// Todos los campos son opcionales: solo se cambia lo que se envía
export class ActualizarUsuarioDto {
  @ApiPropertyOptional({ example: 'María Quispe Mamani' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre completo no puede estar vacío' })
  @MaxLength(120, { message: 'El nombre no puede tener más de 120 caracteres' })
  nombreCompleto?: string;

  @ApiPropertyOptional({ example: 'maria@restaurante.com' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(120, { message: 'El correo no puede tener más de 120 caracteres' })
  correo?: string;

  @ApiPropertyOptional({ example: '76543210' })
  @IsOptional()
  @Matches(/^\d{7,15}$/, { message: 'El celular debe tener solo números (7 a 15 dígitos)' })
  celular?: string;

  @ApiPropertyOptional({ enum: Rol })
  @IsOptional()
  @IsEnum(Rol, { message: 'El rol debe ser ADMIN, RECEPCION o CLIENTE' })
  rol?: Rol;

  @ApiPropertyOptional({ description: 'Solo si se quiere cambiar la contraseña. No puede ser DÉBIL' })
  @IsOptional()
  @IsString({ message: 'La contraseña debe ser texto' })
  @MaxLength(72, { message: 'La contraseña no puede tener más de 72 caracteres' })
  @ContrasenaNoDebil()
  password?: string;
}
