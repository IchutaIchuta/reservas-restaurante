import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@restaurante.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'El correo no es válido' })
  correo: string;

  @ApiProperty({ example: 'TuClave2026!' })
  @IsString({ message: 'La contraseña debe ser texto' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  password: string;

  @ApiProperty({ description: 'id devuelto por GET /api/auth/captcha' })
  @IsString({ message: 'El captchaId debe ser texto' })
  @IsNotEmpty({ message: 'Falta el captchaId' })
  captchaId: string;

  @ApiProperty({ example: 'aB3dE', description: 'Texto que se ve en la imagen del CAPTCHA' })
  @IsString({ message: 'El texto del CAPTCHA debe ser texto' })
  @IsNotEmpty({ message: 'Escribe el texto del CAPTCHA' })
  captchaTexto: string;
}
