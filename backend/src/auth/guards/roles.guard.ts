import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decoradores/roles.decorator.js';
import { Rol } from '../../usuarios/rol.enum.js';
import type { UsuarioAutenticado } from '../jwt.strategy.js';

// Deja pasar solo a los roles indicados con @Roles(). Va después de JwtAuthGuard.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const rolesPermitidos = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    // Sin @Roles(): cualquier usuario autenticado puede entrar
    if (!rolesPermitidos || rolesPermitidos.length === 0) return true;

    const usuario = contexto.switchToHttp().getRequest().user as UsuarioAutenticado | undefined;
    if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
      throw new ForbiddenException('No tienes permiso para realizar esta acción');
    }
    return true;
  }
}
