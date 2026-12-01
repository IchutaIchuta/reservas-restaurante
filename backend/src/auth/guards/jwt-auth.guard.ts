import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Exige un JWT válido en la cabecera "Authorization: Bearer <token>"
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<T>(error: unknown, usuario: T): T {
    if (error) throw error;
    if (!usuario) {
      throw new UnauthorizedException('Debes iniciar sesión (token inválido o vencido)');
    }
    return usuario;
  }
}
