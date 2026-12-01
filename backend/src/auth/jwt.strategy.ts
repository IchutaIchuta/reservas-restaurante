import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { Rol } from '../usuarios/rol.enum.js';

// Datos que guardamos dentro del token
export interface PayloadJwt {
  sub: number;
  correo: string;
  rol: Rol;
}

// Lo que queda en req.user después de validar el token
export interface UsuarioAutenticado {
  id: number;
  correo: string;
  nombreCompleto: string;
  rol: Rol;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usuariosService: UsuariosService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRETO'),
    });
  }

  // Se ejecuta si el token es válido; comprobamos que el usuario siga activo
  async validate(payload: PayloadJwt): Promise<UsuarioAutenticado> {
    const usuario = await this.usuariosService.buscarPorId(payload.sub);
    if (!usuario) {
      throw new UnauthorizedException('El usuario ya no existe o está desactivado');
    }
    return {
      id: usuario.id,
      correo: usuario.correo,
      nombreCompleto: usuario.nombreCompleto,
      rol: usuario.rol,
    };
  }
}
