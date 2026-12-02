import { Controller, Get, Query, Req, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import type { UsuarioAutenticado } from '../auth/jwt.strategy.js';
import { Rol } from '../usuarios/rol.enum.js';
import { LogConsultasService, MAXIMO_FILAS_PDF } from './log-consultas.service.js';
import { FiltrosLogDto, ListarLogDto } from './dto/listar-log.dto.js';

@ApiTags('Log de accesos')
@ApiBearerAuth()
@ApiResponse({ status: 401, description: 'No inició sesión o el token venció' })
@ApiResponse({ status: 403, description: 'Solo ADMIN' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
@Controller('log-accesos')
export class LogAccesosController {
  constructor(private readonly consultas: LogConsultasService) {}

  @Get()
  @ApiOperation({
    summary: '[ADMIN] Registros del log de accesos, paginados',
    description:
      'Del más reciente al más antiguo. Filtros: búsqueda por correo o nombre, evento, rango de fechas ' +
      '(días en hora de Bolivia) e IP. Devuelve datos, total, page, limit y totalPaginas. ' +
      'Cada registro trae fecha y hora ya convertidas a la hora de Bolivia.',
  })
  @ApiResponse({ status: 400, description: 'Filtros inválidos (fecha inexistente, "desde" posterior a "hasta", limit > 100)' })
  listar(@Query() filtros: ListarLogDto) {
    return this.consultas.listar(filtros);
  }

  @Get('resumen')
  @ApiOperation({
    summary: '[ADMIN] Indicadores del log',
    description:
      'Ingresos de hoy (hora de Bolivia), intentos fallidos y bloqueos de las últimas 24 horas, ' +
      'y cuentas bloqueadas en este momento.',
  })
  resumen() {
    return this.consultas.resumen();
  }

  @Get('pdf')
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: '[ADMIN] Log de accesos filtrado en PDF',
    description: `Mismos filtros que el listado, sin paginación (como máximo los ${MAXIMO_FILAS_PDF} registros más recientes).`,
  })
  @ApiResponse({ status: 200, description: 'Archivo PDF' })
  async pdf(@Query() filtros: FiltrosLogDto, @Req() req: Request) {
    const usuario = req.user as UsuarioAutenticado;
    const { pdf, nombre } = await this.consultas.pdf(filtros, usuario.nombreCompleto);
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: `attachment; filename="${nombre}"` });
  }
}
