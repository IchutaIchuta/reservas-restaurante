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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { Rol } from '../usuarios/rol.enum.js';
import { PlatosService } from './platos.service.js';
import { CrearPlatoDto } from './dto/crear-plato.dto.js';
import { ActualizarPlatoDto } from './dto/actualizar-plato.dto.js';
import { ListarPlatosDto } from './dto/listar-platos.dto.js';
import { CambiarDisponibilidadDto } from './dto/cambiar-disponibilidad.dto.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('El id debe ser un número'),
});

// Todos los endpoints son del ADMIN, salvo "disponibilidad" (también RECEPCION)
@ApiTags('Carta - Platos')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'El rol no tiene permiso' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('platos')
export class PlatosController {
  constructor(private readonly platosService: PlatosService) {}

  @Get()
  @ApiOperation({
    summary: '[ADMIN] Lista platos con búsqueda, filtro por categoría y opción de incluir inactivos',
  })
  listar(@Query() filtros: ListarPlatosDto) {
    return this.platosService.listar(filtros);
  }

  @Get(':id')
  @ApiOperation({ summary: '[ADMIN] Obtiene un plato por id' })
  @ApiResponse({ status: 404, description: 'El plato no existe' })
  obtener(@Param('id', idPipe) id: number) {
    return this.platosService.obtener(id);
  }

  @Post()
  @ApiOperation({ summary: '[ADMIN] Crea un plato en una categoría activa' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o categoría desactivada' })
  @ApiResponse({ status: 409, description: 'Ya existe un plato con ese nombre' })
  crear(@Body() dto: CrearPlatoDto) {
    return this.platosService.crear(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: '[ADMIN] Edita un plato (solo los campos enviados)' })
  @ApiResponse({ status: 409, description: 'Ya existe un plato con ese nombre' })
  editar(@Param('id', idPipe) id: number, @Body() dto: ActualizarPlatoDto) {
    return this.platosService.editar(id, dto);
  }

  @Patch(':id/disponibilidad')
  @Roles(Rol.RECEPCION, Rol.ADMIN)
  @ApiOperation({
    summary: '[RECEPCION, ADMIN] Marca el plato como agotado hoy o disponible',
    description: 'Agotado guarda fecha_agotado = hoy; al día siguiente vuelve a estar disponible solo.',
  })
  @ApiResponse({ status: 400, description: 'El plato está desactivado' })
  cambiarDisponibilidad(@Param('id', idPipe) id: number, @Body() dto: CambiarDisponibilidadDto) {
    return this.platosService.cambiarDisponibilidad(id, dto.disponible);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: '[ADMIN] Desactiva un plato (eliminación lógica)' })
  desactivar(@Param('id', idPipe) id: number) {
    return this.platosService.desactivar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: '[ADMIN] Vuelve a activar un plato (su categoría debe estar activa)' })
  restaurar(@Param('id', idPipe) id: number) {
    return this.platosService.restaurar(id);
  }
}
