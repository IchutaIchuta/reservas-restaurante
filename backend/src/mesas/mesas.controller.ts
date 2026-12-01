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
import { MesasService } from './mesas.service.js';
import { CrearMesaDto } from './dto/crear-mesa.dto.js';
import { ActualizarMesaDto } from './dto/actualizar-mesa.dto.js';
import { ListarMesasDto } from './dto/listar-mesas.dto.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('El id debe ser un número'),
});

@ApiTags('Mesas (ADMIN)')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'Solo el ADMIN puede usar estos endpoints' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('mesas')
export class MesasController {
  constructor(private readonly mesasService: MesasService) {}

  @Get()
  @ApiOperation({ summary: 'Lista mesas con búsqueda, filtro por ubicación y opción de incluir inactivas' })
  listar(@Query() filtros: ListarMesasDto) {
    return this.mesasService.listar(filtros);
  }

  // Las rutas fijas van antes de ":id" para que no se confundan con un id
  @Get('resumen')
  @ApiOperation({ summary: 'Total de mesas activas y capacidad total de personas' })
  resumen() {
    return this.mesasService.resumen();
  }

  @Get('ubicaciones')
  @ApiOperation({ summary: 'Ubicaciones registradas (para filtros y sugerencias)' })
  ubicaciones() {
    return this.mesasService.ubicaciones();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene una mesa por id' })
  @ApiResponse({ status: 404, description: 'La mesa no existe' })
  obtener(@Param('id', idPipe) id: number) {
    return this.mesasService.obtener(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una mesa' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Ya existe una mesa con ese número (activa o inactiva)' })
  crear(@Body() dto: CrearMesaDto) {
    return this.mesasService.crear(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita una mesa (solo los campos enviados)' })
  @ApiResponse({ status: 409, description: 'Ya existe una mesa con ese número (activa o inactiva)' })
  editar(@Param('id', idPipe) id: number, @Body() dto: ActualizarMesaDto) {
    return this.mesasService.editar(id, dto);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactiva una mesa (eliminación lógica)' })
  desactivar(@Param('id', idPipe) id: number) {
    return this.mesasService.desactivar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Vuelve a activar una mesa desactivada' })
  restaurar(@Param('id', idPipe) id: number) {
    return this.mesasService.restaurar(id);
  }
}
