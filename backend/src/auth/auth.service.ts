import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import type { Request } from 'express';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { Usuario } from '../usuarios/usuario.entity.js';
import { Rol } from '../usuarios/rol.enum.js';
import { LogAccesosService } from '../log-accesos/log-accesos.service.js';
import { EventoAcceso } from '../log-accesos/log-acceso.entity.js';
import { ConfiguracionService } from '../configuracion/configuracion.service.js';
import { CaptchaService } from './captcha.service.js';
import { CorreoService } from './correo.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RestablecerContrasenaDto } from './dto/restablecer-contrasena.dto.js';
import type { PayloadJwt, UsuarioAutenticado } from './jwt.strategy.js';

const MAX_INTENTOS = 3;
const MINUTOS_TOKEN_RECUPERACION = 15;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly logAccesos: LogAccesosService,
    private readonly captchaService: CaptchaService,
    private readonly correoService: CorreoService,
    private readonly configuracionService: ConfiguracionService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ---------- Registro (siempre CLIENTE) ----------
  async registrar(dto: RegistroDto) {
    if (await this.usuariosService.buscarPorCorreo(dto.correo)) {
      throw new ConflictException('El correo ya está registrado');
    }
    const usuario = await this.usuariosService.crear({ ...dto, rol: Rol.CLIENTE });
    return { mensaje: 'Cuenta creada correctamente. Ya puedes iniciar sesión.', usuario };
  }

  // ---------- Login ----------
  async login(dto: LoginDto, req: Request) {
    // 1. CAPTCHA (de un solo uso)
    if (!(await this.captchaService.validar(dto.captchaId, dto.captchaTexto))) {
      throw new BadRequestException('El CAPTCHA es incorrecto o ya venció. Pide uno nuevo.');
    }

    // 2. ¿Existe el usuario y está activo?
    const usuario = await this.usuariosService.buscarPorCorreoConPassword(dto.correo);
    if (!usuario || !usuario.activo) {
      await this.logAccesos.registrar(EventoAcceso.INTENTO_FALLIDO, dto.correo, req);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    // 3. ¿Está bloqueado?
    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
      await this.logAccesos.registrar(EventoAcceso.INTENTO_FALLIDO, usuario.correo, req, usuario.id);
      throw this.errorBloqueo(usuario.bloqueadoHasta);
    }

    // 4. Contraseña incorrecta: suma un intento y bloquea al llegar a 3
    if (!(await bcrypt.compare(dto.password, usuario.passwordHash))) {
      return this.registrarIntentoFallido(usuario, req);
    }

    // 5. Login correcto: reinicia los intentos y genera el JWT
    await this.usuariosService.actualizar(usuario.id, {
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
    await this.logAccesos.registrar(EventoAcceso.INGRESO, usuario.correo, req, usuario.id);

    const payload: PayloadJwt = { sub: usuario.id, correo: usuario.correo, rol: usuario.rol };
    const datos = this.usuariosService.quitarDatosSensibles(usuario);
    return {
      token: await this.jwtService.signAsync(payload),
      usuario: { ...datos, intentosFallidos: 0, bloqueadoHasta: null },
    };
  }

  private async registrarIntentoFallido(usuario: Usuario, req: Request): Promise<never> {
    const intentos = usuario.intentosFallidos + 1;
    await this.logAccesos.registrar(EventoAcceso.INTENTO_FALLIDO, usuario.correo, req, usuario.id);

    if (intentos >= MAX_INTENTOS) {
      // Los minutos de bloqueo se leen de la tabla configuracion
      const { minutosBloqueo: minutos } = await this.configuracionService.obtener();
      const bloqueadoHasta = new Date(Date.now() + minutos * 60 * 1000);
      await this.usuariosService.actualizar(usuario.id, { intentosFallidos: 0, bloqueadoHasta });
      await this.logAccesos.registrar(EventoAcceso.BLOQUEO, usuario.correo, req, usuario.id);
      throw this.errorBloqueo(bloqueadoHasta);
    }

    await this.usuariosService.actualizar(usuario.id, { intentosFallidos: intentos });
    const restantes = MAX_INTENTOS - intentos;
    throw new UnauthorizedException(
      `Correo o contraseña incorrectos. Te ${restantes === 1 ? 'queda 1 intento' : `quedan ${restantes} intentos`}.`,
    );
  }

  // Respuesta 403 con el tiempo que falta para desbloquear
  private errorBloqueo(bloqueadoHasta: Date) {
    const segundosRestantes = Math.ceil((bloqueadoHasta.getTime() - Date.now()) / 1000);
    const minutos = Math.floor(segundosRestantes / 60);
    const segundos = segundosRestantes % 60;
    return new ForbiddenException({
      statusCode: 403,
      error: 'Cuenta bloqueada',
      message: `Cuenta bloqueada por demasiados intentos fallidos. Intenta de nuevo en ${minutos} min ${segundos} s.`,
      segundosRestantes,
      bloqueadoHasta,
    });
  }

  // ---------- Logout ----------
  async logout(usuario: UsuarioAutenticado, req: Request) {
    await this.logAccesos.registrar(EventoAcceso.SALIDA, usuario.correo, req, usuario.id);
    return { mensaje: 'Sesión cerrada correctamente' };
  }

  // ---------- Perfil ----------
  async perfil(usuario: UsuarioAutenticado) {
    return this.usuariosService.buscarPorId(usuario.id);
  }

  // ---------- Recuperar contraseña ----------
  async olvideContrasena(correo: string) {
    const respuesta = {
      mensaje: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña.',
    };

    const usuario = await this.usuariosService.buscarPorCorreo(correo);
    if (!usuario || !usuario.activo) return respuesta; // mismo mensaje exista o no

    // Token aleatorio: al usuario se le envía el original, en la BD se guarda su hash
    const token = randomBytes(32).toString('hex');
    await this.usuariosService.actualizar(usuario.id, {
      tokenRecuperacionHash: hashToken(token),
      tokenRecuperacionExpira: new Date(Date.now() + MINUTOS_TOKEN_RECUPERACION * 60 * 1000),
    });

    const frontend = this.config.get<string>('FRONTEND_URL', 'http://localhost:5173');
    const enlace = `${frontend}/restablecer?token=${token}`;
    try {
      await this.correoService.enviarRecuperacion(usuario.correo, usuario.nombreCompleto, enlace);
    } catch (error) {
      this.logger.error(`No se pudo enviar el correo a ${usuario.correo}: ${String(error)}`);
    }
    return respuesta;
  }

  async restablecerContrasena(dto: RestablecerContrasenaDto) {
    const usuario = await this.usuariosService.buscarPorTokenRecuperacion(hashToken(dto.token));
    if (
      !usuario ||
      !usuario.tokenRecuperacionExpira ||
      usuario.tokenRecuperacionExpira < new Date()
    ) {
      throw new BadRequestException('El enlace no es válido o ya venció. Solicita uno nuevo.');
    }

    // Nueva contraseña; el token deja de servir y se quita el bloqueo
    await this.usuariosService.actualizar(usuario.id, {
      passwordHash: await bcrypt.hash(dto.password, 10),
      tokenRecuperacionHash: null,
      tokenRecuperacionExpira: null,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }
}

// SHA-256 del token (se puede buscar en la BD, a diferencia de bcrypt)
function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
