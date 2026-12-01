import { SetMetadata } from '@nestjs/common';
import { Rol } from '../../usuarios/rol.enum.js';

export const ROLES_KEY = 'roles';

// Uso: @Roles(Rol.ADMIN, Rol.RECEPCION) junto con @UseGuards(JwtAuthGuard, RolesGuard)
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
