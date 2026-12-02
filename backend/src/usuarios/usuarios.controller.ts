import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import type { UsuarioAutenticado } from '../auth/jwt.strategy.js';
import { Rol } from './rol.enum.js';
import { UsuariosService } from './usuarios.service.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto.js';
import { ListarUsuariosDto } from './dto/listar-usuarios.dto.js';

// Valida que el :id de la URL sea un número
const idPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('El id debe ser un número'),
});

@ApiTags('Usuarios (ADMIN)')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'Solo el ADMIN puede usar estos endpoints' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Lista usuarios con búsqueda, filtro por rol y opción de incluir inactivos' })
  listar(@Query() filtros: ListarUsuariosDto) {
    return this.usuariosService.listar(filtros);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene un usuario por id' })
  @ApiResponse({ status: 404, description: 'El usuario no existe' })
  obtener(@Param('id', idPipe) id: number) {
    return this.usuariosService.obtener(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crea un usuario del personal (ADMIN o RECEPCION)' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o contraseña DÉBIL' })
  @ApiResponse({ status: 409, description: 'El correo ya está registrado' })
  crear(@Body() dto: CrearUsuarioDto) {
    return this.usuariosService.crearPersonal(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita un usuario (solo los campos enviados)' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o intento de cambiar el propio rol' })
  @ApiResponse({ status: 409, description: 'El correo ya está registrado' })
  editar(
    @Param('id', idPipe) id: number,
    @Body() dto: ActualizarUsuarioDto,
    @Req() req: Request,
  ) {
    return this.usuariosService.editar(id, dto, (req.user as UsuarioAutenticado).id);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactiva un usuario (eliminación lógica). No se puede a uno mismo' })
  desactivar(@Param('id', idPipe) id: number, @Req() req: Request) {
    return this.usuariosService.desactivar(id, (req.user as UsuarioAutenticado).id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Vuelve a activar un usuario desactivado' })
  restaurar(@Param('id', idPipe) id: number) {
    return this.usuariosService.restaurar(id);
  }

  @Patch(':id/desbloquear')
  @ApiOperation({ summary: 'Quita el bloqueo por intentos fallidos' })
  desbloquear(@Param('id', idPipe) id: number) {
    return this.usuariosService.desbloquear(id);
  }
}
