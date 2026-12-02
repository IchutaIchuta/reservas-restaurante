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
import { CategoriasService } from './categorias.service.js';
import { CrearCategoriaDto } from './dto/crear-categoria.dto.js';
import { ActualizarCategoriaDto } from './dto/actualizar-categoria.dto.js';
import { ListarCategoriasDto } from './dto/listar-categorias.dto.js';

const idPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('El id debe ser un número'),
});

@ApiTags('Carta - Categorías (ADMIN)')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'Solo el ADMIN puede usar estos endpoints' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriasService: CategoriasService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista categorías (orden de la carta) con búsqueda, cantidad de platos activos y opción de incluir inactivas',
  })
  listar(@Query() filtros: ListarCategoriasDto) {
    return this.categoriasService.listar(filtros);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene una categoría por id' })
  @ApiResponse({ status: 404, description: 'La categoría no existe' })
  obtener(@Param('id', idPipe) id: number) {
    return this.categoriasService.obtener(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una categoría' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Ya existe una categoría con ese nombre' })
  crear(@Body() dto: CrearCategoriaDto) {
    return this.categoriasService.crear(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita una categoría (solo los campos enviados)' })
  @ApiResponse({ status: 409, description: 'Ya existe una categoría con ese nombre' })
  editar(@Param('id', idPipe) id: number, @Body() dto: ActualizarCategoriaDto) {
    return this.categoriasService.editar(id, dto);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactiva una categoría (eliminación lógica). No se permite si tiene platos activos' })
  @ApiResponse({ status: 400, description: 'Ya está desactivada o tiene platos activos' })
  desactivar(@Param('id', idPipe) id: number) {
    return this.categoriasService.desactivar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Vuelve a activar una categoría desactivada' })
  restaurar(@Param('id', idPipe) id: number) {
    return this.categoriasService.restaurar(id);
  }
}
