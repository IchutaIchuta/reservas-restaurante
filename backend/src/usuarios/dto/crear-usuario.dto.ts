import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { ContrasenaNoDebil } from '../../auth/fortaleza-contrasena.js';
import { Rol } from '../rol.enum.js';

// El ADMIN solo puede crear personal: ADMIN o RECEPCION
const ROLES_PERSONAL = [Rol.ADMIN, Rol.RECEPCION];

export class CrearUsuarioDto {
  @ApiProperty({ example: 'María Quispe' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @MaxLength(120, { message: 'El nombre no puede tener más de 120 caracteres' })
  nombreCompleto: string;

  @ApiProperty({ example: 'maria@restaurante.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(120, { message: 'El correo no puede tener más de 120 caracteres' })
  correo: string;

  @ApiProperty({ example: '76543210', description: 'Solo números, de 7 a 15 dígitos' })
  @Matches(/^\d{7,15}$/, { message: 'El celular debe tener solo números (7 a 15 dígitos)' })
  celular: string;

  @ApiProperty({ example: 'Recepcion2026!', description: 'No puede ser DÉBIL' })
  @IsString({ message: 'La contraseña debe ser texto' })
  @MaxLength(72, { message: 'La contraseña no puede tener más de 72 caracteres' })
  @ContrasenaNoDebil()
  password: string;

  @ApiProperty({ enum: ROLES_PERSONAL, example: Rol.RECEPCION })
  @IsIn(ROLES_PERSONAL, { message: 'El rol debe ser ADMIN o RECEPCION' })
  rol: Rol;
}
