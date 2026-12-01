import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { CaptchaService } from './captcha.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { OlvideContrasenaDto } from './dto/olvide-contrasena.dto.js';
import { RestablecerContrasenaDto } from './dto/restablecer-contrasena.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import type { UsuarioAutenticado } from './jwt.strategy.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly captchaService: CaptchaService,
  ) {}

  @Get('captcha')
  @ApiOperation({ summary: 'Genera un CAPTCHA (id + imagen SVG). Vence en 5 min y es de un solo uso' })
  captcha() {
    return this.captchaService.generar();
  }

  @Post('registro')
  @ApiOperation({ summary: 'Registro público. Siempre crea un usuario CLIENTE' })
  @ApiResponse({ status: 201, description: 'Cuenta creada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o contraseña DÉBIL' })
  @ApiResponse({ status: 409, description: 'El correo ya está registrado' })
  registrar(@Body() dto: RegistroDto) {
    return this.authService.registrar(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicia sesión con correo, contraseña y CAPTCHA. Devuelve el JWT' })
  @ApiResponse({ status: 200, description: 'Login correcto: token + usuario' })
  @ApiResponse({ status: 400, description: 'CAPTCHA incorrecto o vencido' })
  @ApiResponse({ status: 401, description: 'Correo o contraseña incorrectos' })
  @ApiResponse({ status: 403, description: 'Cuenta bloqueada (incluye segundosRestantes)' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, req);
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cierra sesión (registra SALIDA en el log de accesos)' })
  logout(@Req() req: Request) {
    return this.authService.logout(req.user as UsuarioAutenticado, req);
  }

  @Get('perfil')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Datos del usuario que inició sesión' })
  perfil(@Req() req: Request) {
    return this.authService.perfil(req.user as UsuarioAutenticado);
  }

  @Post('olvide-contrasena')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envía un enlace para restablecer la contraseña (vence en 15 min)' })
  olvideContrasena(@Body() dto: OlvideContrasenaDto) {
    return this.authService.olvideContrasena(dto.correo);
  }

  @Post('restablecer-contrasena')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cambia la contraseña usando el token del enlace' })
  @ApiResponse({ status: 400, description: 'Token inválido/vencido o contraseña DÉBIL' })
  restablecerContrasena(@Body() dto: RestablecerContrasenaDto) {
    return this.authService.restablecerContrasena(dto);
  }
}
